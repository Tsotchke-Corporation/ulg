import{t as e}from"./preload-helper-CwQZjUKM.js";import{t}from"./targetOrbitControls-D5XKBd_L.js";var n=`ulg2.sodium-water-gpu-engine.v1`,r=Object.freeze({GN:32,N_GRID:1024*32,DOMAIN_M:3,DT_S:.001,SUBSTEPS_DEFAULT:20,PARAMS_BYTES:128,TELEMETRY_BYTES:64,SOA_PLANES:12,SOA_FLOATS_PER_PARTICLE:48,SOA_BYTES_PER_PARTICLE:192,MAX_BUFFER_BYTES_LIMIT:64*1024*1024,MAX_SUPPORTED_CAP:262144,MAX_ESK_SOURCE_BYTES:65536,MAX_ESK_PAREN_DEPTH:64,MAX_ESK_LET_BINDINGS:64,M_NA:.02298977,M_H2O:.01801528,M_NAOH:.03999711,M_H2:.00201588,A_NA:.02298977,A_H:.00100794,A_O:.0159994,CP_NA:1230,CP_H2O:4184,CP_NAOH:1490,CP_H2:14304,RHO_NA:968,RHO_H2O:1e3,WATER_TOP_Y_M:1,FLAG_H2_FLARE:1,FLAG_THERMAL_COND:2,FLAG_ARRHENIUS_RXN:4,FLAGS_ALL:7}),i=Object.freeze([`sw_cell_clear`,`sw_cell_count`,`sw_scan_blocks`,`sw_scan_tops`,`sw_scatter_sort`,`sw_overflow_sort`,`sw_cell_reduce_p2g_react`,`sw_cell_face_react`,`sw_node_collect`,`sw_grid_update_thermal`,`sw_g2p_chem_update`,`sw_telemetry_reduce`]),a=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256}),o=1;function s(e,t,n){return e<t?t:e>n?n:e}function c(e){let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t^=i,t=Math.imul(t,16777619)>>>0,n^=i^r&255,n=Math.imul(n,2246822507)>>>0}return`${t.toString(16).padStart(8,`0`)}${n.toString(16).padStart(8,`0`)}`}function l(e){let t=``,n=0,r=e.length,i=0;for(;n<r;){let a=e[n],o=n+1<r?e[n+1]:``;if(i===0&&a===`/`&&o===`/`){for(n+=2;n<r&&e[n]!==`
`;)n+=1;continue}if(a===`/`&&o===`*`){i+=1,n+=2;continue}if(i>0&&a===`*`&&o===`/`){--i,n+=2;continue}i===0&&(t+=a),n+=1}return i===0?t:null}function u(e){if(typeof e!=`string`||!e.trim())return!0;let t=l(e);if(t===null)return!0;let n=/@\s*workgroup_size\s*\(([^)]*)\)/g,r,i=0;for(;(r=n.exec(t))!==null;){i+=1;let e=r[1].split(`,`).map(e=>e.trim()).filter(e=>e.length>0);if(e.length===0||e.length>3)return!0;let t=1;for(let n of e){let e=NaN;if(/^0[xX][0-9a-fA-F]+[uUiI]?$/.test(n)?e=parseInt(n.replace(/[uUiI]$/,``),16):/^\d+[uUiI]?$/.test(n)&&(e=parseInt(n.replace(/[uUiI]$/,``),10)),!Number.isSafeInteger(e)||e<=0)return!0;t*=e}if(t<=1)return!0}return i===0}function d(e){if(typeof e!=`string`||e.length===0)throw TypeError(`[ulg2-sw] Emitted WGSL source must be a non-empty string`);let t=`// === MODULE: `,n=e.indexOf(t);if(n<0)throw Error(`[ulg2-sw] Emitted WGSL missing module markers`);let r=e.slice(0,n),a=e.slice(n).split(t).filter(Boolean),o=Object.create(null);for(let e of a){let t=e.indexOf(`
`);if(t<0)continue;let n=e.slice(0,t).replace(/\s*===\s*$/,``).trim();o[n]=`${r}\n${e.slice(t+1)}`}for(let e of i)if(!o[e])throw Error(`[ulg2-sw] Emitted WGSL missing required module: ${e}`);return o}function f(e){if(typeof TextEncoder<`u`)return new TextEncoder().encode(e).byteLength;let t=0;for(let n=0;n<e.length;n+=1){let r=e.charCodeAt(n);r<=127?t+=1:r<=2047?t+=2:r>=55296&&r<=56319?(t+=4,n+=1):t+=3}return t}function p(e){if(typeof e!=`string`||e.trim().length===0)throw Error(`[ulg2-sw] Eshkol .esk source must be non-empty`);if(e.length>r.MAX_ESK_SOURCE_BYTES)throw RangeError(`[ulg2-sw] Eshkol .esk source exceeds ${r.MAX_ESK_SOURCE_BYTES}-byte safety limit`);let t=f(e);if(t>r.MAX_ESK_SOURCE_BYTES)throw RangeError(`[ulg2-sw] Eshkol .esk UTF-8 payload (${t} B) exceeds ${r.MAX_ESK_SOURCE_BYTES}-byte safety limit`);for(let t=0;t<e.length;t+=1){let n=e.charCodeAt(t);if(n===0)throw Error(`[ulg2-sw] Eshkol .esk source contains forbidden NUL byte`);if(n<32&&n!==9&&n!==10&&n!==13)throw Error(`[ulg2-sw] Eshkol .esk source contains forbidden control character (0x${n.toString(16)})`)}let n=[],i=!1,a=!1,o=0,s=0,c=0,l=e.length;for(;c<l;){let t=e[c];if(a){(t===`
`||t===`\r`)&&(a=!1),c+=1;continue}if(i){if(t===`\\`){c+=2;continue}t===`"`&&(i=!1),c+=1;continue}if(t===`;`){a=!0,c+=1;continue}if(t===`"`){n.length>0&&(n[n.length-1].expectingFormHead=!1),i=!0,c+=1;continue}if(t===` `||t===`	`||t===`
`||t===`\r`){c+=1;continue}if(t===`(`){let e=n.length+1;if(e>r.MAX_ESK_PAREN_DEPTH)throw Error(`[ulg2-sw] Eshkol .esk parenthesis nesting depth exceeds limit (${r.MAX_ESK_PAREN_DEPTH})`);e>s&&(s=e);let t=n.length>0?n[n.length-1]:null;if(t&&(t.expectingFormHead=!1),t&&t.kind===`let-form`&&t.awaitingBindingList)t.awaitingBindingList=!1,n.push({kind:`let-bindings`,expectingFormHead:!1,awaitingBindingList:!1});else if(t&&t.kind===`let-bindings`){if(o+=1,o>r.MAX_ESK_LET_BINDINGS)throw Error(`[ulg2-sw] Eshkol .esk let/let* binding count exceeds limit (${r.MAX_ESK_LET_BINDINGS})`);n.push({kind:`let-binding`,expectingFormHead:!1,awaitingBindingList:!1})}else n.push({kind:`normal`,expectingFormHead:!0,awaitingBindingList:!1});c+=1;continue}if(t===`)`){if(n.length===0)throw Error(`[ulg2-sw] Eshkol .esk has unbalanced closing parenthesis`);n.pop(),c+=1;continue}let u=c;for(;c<l;){let t=e[c];if(t===` `||t===`	`||t===`
`||t===`\r`||t===`(`||t===`)`||t===`;`||t===`"`)break;c+=1}let d=e.slice(u,c),f=n.length>0?n[n.length-1]:null;f&&f.expectingFormHead&&(f.expectingFormHead=!1,(d===`let`||d===`let*`||d===`letrec`)&&(f.kind=`let-form`,f.awaitingBindingList=!0))}if(i)throw Error(`[ulg2-sw] Eshkol .esk has unterminated string literal`);if(n.length!==0)throw Error(`[ulg2-sw] Eshkol .esk has unbalanced parentheses`);return{byteLen:t,maxDepth:s,totalLetBindings:o}}function m(e,t,n){let r=t/Math.max(.1,n),i=e*.125,a=Math.max(2,Math.round(Math.cbrt(i))),o=Math.max(4,Math.round(a*.28)),s=null;for(let t=Math.max(2,a-o);t<=a+o;t+=1)for(let n=Math.max(2,t-1);n<=t+1;n+=1)for(let a=Math.max(2,t-1);a<=t+1;a+=1){let o=t*n*a;if(o<8||o>=e*.3||o<e*.06)continue;let c=e-o,l=Math.max(2,Math.round(Math.cbrt(c*r*r)));for(let e=Math.max(2,l-5);e<=l+5;e+=1){if(c%e!==0)continue;let r=c/e,u=Math.round(Math.sqrt(r)),d=Math.max(4,Math.round(u*.12));for(let f=Math.max(2,u-d);f<=u+d;f+=1){if(r%f!==0)continue;let d=r/f;if(Math.abs(f-d)>Math.max(4,Math.round(u*.15)))continue;let p=Math.abs(f-d)*8+Math.abs(e-l)*2+(Math.abs(t-n)+Math.abs(t-a)+Math.abs(n-a))*3+Math.abs(o-i)/Math.max(1,i)*12;(!s||p<s.score)&&(s={exact:!0,nxNa:t,nyNa:n,nzNa:a,nNa:o,nxW:f,nyW:e,nzW:d,nWater:c,score:p})}}}if(s)return s;let c=Math.max(2,Math.floor(Math.cbrt(i)+.5)),l=c*c*c;l>=e>>>1&&(c=Math.max(2,Math.floor(Math.cbrt(e*.25))),l=c*c*c);let u=e-l,d=Math.max(2,Math.round(Math.cbrt(u*r*r))),f=Math.max(4,u-(d-1)),p=Math.max(2,Math.min(Math.floor(Math.sqrt(f)),Math.round(Math.sqrt(u/d))));return{exact:!1,nxNa:c,nyNa:c,nzNa:c,nNa:l,nxW:p,nyW:d,nzW:p,nWater:u}}function h(e,t={}){let n=Math.trunc(Number(e));if(!Number.isSafeInteger(n)||n<64||n>r.MAX_SUPPORTED_CAP)throw RangeError(`[ulg2-sw] Particle capacity must be in [64, ${r.MAX_SUPPORTED_CAP}], got ${e}`);let i=Number.isFinite(t.waterYMin)?t.waterYMin:.18,a=Number.isFinite(t.waterYMax)?t.waterYMax:1,o=Number.isFinite(t.waterXZMin)?t.waterXZMin:.2,s=Number.isFinite(t.waterXZSpan)?t.waterXZSpan:2.6,c=Number.isFinite(t.naSize)?t.naSize:.6,l=Number.isFinite(t.naXMin)?t.naXMin:1.2,u=Number.isFinite(t.naYMin)?t.naYMin:1.22,d=Number.isFinite(t.naZMin)?t.naZMin:1.2,f=Number.isFinite(t.naVy)?t.naVy:-1.8,p=Number.isFinite(t.tWaterK)?t.tWaterK:293.15,h=Number.isFinite(t.tNaK)?t.tNaK:300,_=Math.max(.1,a-i),v=new Float32Array(r.SOA_FLOATS_PER_PARTICLE*n),y=m(n,_,s),{nxNa:b,nyNa:x,nzNa:ee,nNa:S,nxW:C,nyW:w,nzW:T,nWater:E}=y,te=s*_*s,ne=c*c*c,re=te/E,ie=r.RHO_H2O*re,ae=ne/S,oe=r.RHO_NA*ae,D=Math.fround(ie),se=Math.fround(re),ce=Math.fround(ie*r.CP_H2O*p),O=Math.fround(p);function k(e,t,r,i){let o=4*e,s=4*(n+e),c=4*(2*n+e),l=4*(3*n+e),u=4*(4*n+e),d=4*(5*n+e),f=4*(6*n+e),p=4*(10*n+e),m=4*(11*n+e);v[o+0]=Math.fround(t),v[o+1]=Math.fround(Math.min(a,r)),v[o+2]=Math.fround(i),v[o+3]=D,v[s+3]=O,v[c+1]=D,v[l+2]=ce,v[u+0]=1,v[u+3]=1,v[d+1]=1,v[f+2]=1,v[f+3]=se,v[p+0]=.08,v[p+1]=.42,v[p+2]=.78,v[p+3]=0,v[m+0]=0}if(y.exact){let e=0;for(let t=0;t<w;t+=1){let n=i+_*((t+.5)/w);for(let t=0;t<T;t+=1){let r=o+s*((t+.5)/T);for(let t=0;t<C;t+=1){let i=o+s*((t+.5)/C);k(e,i,n,r),e+=1}}}}else{let e=E-C*T,t=Math.max(1,w-1),n=Math.floor(e/t),r=e-n*t,a=0;for(let e=0;e<t;e+=1){let t=n+ +(e<r),c=i+_*((e+.5)/w),l=Math.max(1,Math.ceil(t/Math.max(1,Math.round(Math.sqrt(t))))),u=0;for(let e=0;e<l&&u<t;e+=1){let n=t-u,r=l-e,i=Math.ceil(n/r),d=o+s*((e+.5)/l);for(let e=0;e<i&&u<t;e+=1){let t=o+s*((e+.5)/i);k(a,t,c,d),a+=1,u+=1}}}let c=i+_*((w-.5)/w);for(let e=0;e<T;e+=1){let t=o+s*((e+.5)/T);for(let e=0;e<C;e+=1){let n=o+s*((e+.5)/C);k(a,n,c,t),a+=1}}}let A=Math.fround(oe),j=Math.fround(ae),le=Math.fround(oe*r.CP_NA*h),M=Math.fround(h),ue=Math.fround(f);for(let e=0;e<S;e+=1){let t=E+e,r=e%b,i=Math.floor(e/b)%x,a=Math.floor(e/(b*x)),o=Math.fround(l+c*((r+.5)/b)),s=Math.fround(u+c*((i+.5)/x)),f=Math.fround(d+c*((a+.5)/ee)),p=4*t,m=4*(n+t),h=4*(2*n+t),g=4*(3*n+t),_=4*(4*n+t),y=4*(5*n+t),S=4*(6*n+t),C=4*(10*n+t),w=4*(11*n+t);v[p+0]=o,v[p+1]=s,v[p+2]=f,v[p+3]=A,v[m+1]=ue,v[m+3]=M,v[h+0]=A,v[g+2]=le,v[_+0]=1,v[_+3]=1,v[y+1]=1,v[S+2]=1,v[S+3]=j,v[C+0]=.84,v[C+1]=.86,v[C+2]=.9,v[C+3]=0,v[w+0]=1,v[w+2]=1}let de=g(n,v);return{soa:v,cap:n,nWater:E,nSodium:S,waterDims:{nx:C,ny:w,nz:T,exact:y.exact},naDims:{nx:b,ny:x,nz:ee},initialStats:de}}function g(e,t){let n=0,i=0,a=0,o=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=r.SOA_FLOATS_PER_PARTICLE*e;for(let e=0;e<_;e+=1)Number.isFinite(t[e])||(g+=1);for(let r=0;r<e;r+=1){let g=4*r,_=4*(e+r),v=4*(2*e+r),y=4*(3*e+r),b=4*(11*e+r),x=t[g+3];if(x>0&&Number.isFinite(x)){let e=t[v+0],r=t[v+1],ee=t[v+2],S=t[v+3],C=s(t[y+1],0,1),w=t[_+3],T=t[_+0],E=t[_+1],te=t[_+2];n+=x,i+=e,a+=r,o+=ee,c+=S,l+=r*C,w>u&&(u=w),S>1e-7&&t[g+1]>d&&(d=t[g+1]),f+=t[b+1],p+=.5*x*(T*T+E*E+te*te),m+=t[y+2],h+=t[y+3]}}let v=i+o*(r.A_NA/r.M_NAOH),y=a*(2*r.A_H/r.M_H2O)+o*(r.A_H/r.M_NAOH)+c,b=a*(r.A_O/r.M_H2O)+o*(r.A_O/r.M_NAOH);return{mTot:n,mSpeciesSum:i+a+o+c,mNa:i,mH2o:a,mNaoh:o,mH2:c,mSteam:l,tMax:u,yH2Max:d,plumeRiseM:d>0?d-r.WATER_TOP_Y_M:0,xiTot:f,eKin:p,eTherm:m,qTot:h,elemNa:v,elemH:y,elemO:b,nanCount:g}}function _(e,t=null){let n=new Float32Array(e,0,16),i=new Uint32Array(e,0,16),a=n[0],o=n[1],s=n[2],c=n[3],l=n[4],u=n[5],d=n[6],f=n[7],p=n[8],m=n[9],h=n[10],g=n[11],_=i[12],v=i[13],y=i[14],b=i[15],x=o+s+c+l,ee=o+c*(r.A_NA/r.M_NAOH),S=s*(2*r.A_H/r.M_H2O)+c*(r.A_H/r.M_NAOH)+l,C=s*(r.A_O/r.M_H2O)+c*(r.A_O/r.M_NAOH),w=0,T=0,E=0,te=0;return t&&t.mTot>0&&(w=Math.abs(x-t.mTot)/t.mTot,T=t.elemNa>0?Math.abs(ee-t.elemNa)/t.elemNa:0,E=t.elemH>0?Math.abs(S-t.elemH)/t.elemH:0,te=t.elemO>0?Math.abs(C-t.elemO)/t.elemO:0),{mTot:a,mSpeciesSum:x,mNa:o,mH2o:s,mNaoh:c,mH2:l,mSteam:u,tMax:d,yH2Max:f,plumeRiseM:f>0?f-r.WATER_TOP_Y_M:0,xiTot:p,eKin:m,eTherm:h,qTot:g,elemNa:ee,elemH:S,elemO:C,relMassErr:w,relElemNaErr:T,relElemHErr:E,relElemOErr:te,nanCount:_,hashLo:v,hashHi:y,gpuHashHex:`${(y>>>0).toString(16).padStart(8,`0`)}${(v>>>0).toString(16).padStart(8,`0`)}`,activeParticles:b}}function v(e,t,n=`f32`){if(!e||typeof e.ccall!=`function`)throw TypeError(`[ulg2-sw] Invalid ulg_sodium_water_emitter WASM module`);p(t);let r=+(n===`sf64`),i=typeof performance<`u`?performance.now():Date.now(),a=e.ccall(`eshkol_sw_compile_esk_to_wgsl_alloc`,`number`,[`string`,`number`],[t,r]);if(!a)throw Error(`[ulg2-sw] Eshkol compiler rejected .esk source (syntax error, invalid signature, or forbidden GPU operation)`);let o=``;try{o=e.UTF8ToString(a)}finally{typeof e._free==`function`&&e._free(a)}let s=(typeof performance<`u`?performance.now():Date.now())-i;if(!o||o.length<512)throw Error(`[ulg2-sw] Eshkol compiler produced empty/truncated WGSL`);if(u(o))throw Error(`[ulg2-sw] Emitted WGSL failed workgroup hygiene validation`);let l=typeof e._ulg_sw_emitter_abi_version==`function`?e._ulg_sw_emitter_abi_version()>>>0:655361;return{wgsl:o,compileMs:s,wgslBytes:o.length,wgslHash:c(o),precision:r?`sf64`:`f32`,abiVersion:l}}async function y(e){if(globalThis.crypto&&globalThis.crypto.subtle&&typeof globalThis.crypto.subtle.digest==`function`){let t=await globalThis.crypto.subtle.digest(`SHA-256`,e),n=new Uint8Array(t),r=``;for(let e=0;e<n.length;e+=1)r+=n[e].toString(16).padStart(2,`0`);return r}let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e[r];t^=i,t=Math.imul(t,16777619)>>>0,n^=i^r&255,n=Math.imul(n,2246822507)>>>0}return`${t.toString(16).padStart(8,`0`)}${n.toString(16).padStart(8,`0`)}`}async function b(t,l={}){if(!t||typeof t.createBuffer!=`function`||typeof t.createComputePipeline!=`function`)throw TypeError(`[ulg2-sw] Valid WebGPU GPUDevice is required`);let f=Math.trunc(Number(l.cap??1e4));if(!Number.isSafeInteger(f)||f<64||f>r.MAX_SUPPORTED_CAP)throw RangeError(`[ulg2-sw] cap must be in [64, ${r.MAX_SUPPORTED_CAP}], got ${l.cap}`);let m=r.GN,b=r.N_GRID,x=Math.min(b,f),ee=Math.ceil(Math.max(f,b)/64),S=Math.ceil(f/64),C=Math.ceil(b/512),w=Math.ceil(b/64),T=Math.ceil(x/64),E=Math.ceil(m/4),te=l.emitterModule?Promise.resolve(l.emitterModule):null,ne=l.emitterUrl||new URL(``+new URL(`ulg_sodium_water_emitter-N9fOU2sc.mjs`,import.meta.url).href,``+import.meta.url).href;async function re(){return te||=(async()=>{let t=await e(()=>import(ne),[],import.meta.url),n=t.default||t;if(typeof n!=`function`)throw Error(`[ulg2-sw] Emitter module at ${ne} did not export a factory`);return n()})().catch(e=>{throw te=null,e}),te}let ie=l.precision===`sf64`?`sf64`:`f32`,ae=l.wgslSource||``;if(!ae)if(l.eskSource)ae=v(await re(),l.eskSource,ie).wgsl;else throw TypeError(`[ulg2-sw] Either options.wgslSource or options.eskSource is required`);let oe=[],D=0,se=0;function ce(){for(let e of oe)try{e.destroy()}catch{}oe.length=0}function O(e,n,i){let o=Math.max(16,Math.ceil(e/16)*16);if(o>=r.MAX_BUFFER_BYTES_LIMIT)throw ce(),RangeError(`[ulg2-sw] Buffer "${i}" (${o} B) exceeds 64 MiB architectural limit`);let s=Number(t.limits?.maxStorageBufferBindingSize);if((n&a.STORAGE)!==0&&Number.isFinite(s)&&s>0&&o>s)throw ce(),RangeError(`[ulg2-sw] Storage buffer "${i}" (${o} B) exceeds device maxStorageBufferBindingSize (${s} B)`);try{let e=t.createBuffer({size:o,usage:n,label:i});return oe.push(e),o>D&&(D=o),se+=o,e}catch(e){throw ce(),e}}let k=a.STORAGE|a.COPY_SRC|a.COPY_DST,A=O(r.PARAMS_BYTES,a.UNIFORM|a.COPY_DST,`sw-params`),j=O(r.SOA_BYTES_PER_PARTICLE*f,k,`sw-p-soa`),le=O(b*4,k,`sw-cell-counts`),M=O(b*4,k,`sw-cell-offsets`),ue=O(b*4,k,`sw-cell-cursors`),de=O(256*4,k,`sw-block-sums`),N=O(16,k|a.INDIRECT,`sw-active-meta`),P=O(b*4,k,`sw-active-cids`),fe=O(b*4,k,`sw-cell-active-id`),pe=O(f*4,k,`sw-sorted-pidx`),me=O(x*27*48,k,`sw-cell-corners`),F=O(x*16,k,`sw-cell-chem`),he=O(x*16,k,`sw-cell-rxn`),ge=O(2*b*16,k,`sw-grid-a`),_e=O(2*b*16,k,`sw-grid-b`),ve=O(r.TELEMETRY_BYTES,a.STORAGE|a.COPY_SRC,`sw-telemetry`),I=O(r.TELEMETRY_BYTES,a.MAP_READ|a.COPY_DST,`sw-telemetry-read`);function L(e){let n=(e,n,r)=>t.createBindGroup({label:r,layout:e.getBindGroupLayout(0),entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))});return{clear:n(e.sw_cell_clear,[A,le,N,fe,pe],`bg-sw-clear`),count:n(e.sw_cell_count,[A,j,le,N],`bg-sw-count`),scanB:n(e.sw_scan_blocks,[A,le,M,fe,de],`bg-sw-scan-b`),scanT:n(e.sw_scan_tops,[A,le,de,M,ue,fe,P,N],`bg-sw-scan-t`),scatter:n(e.sw_scatter_sort,[A,j,ue,pe],`bg-sw-scatter`),ovf:n(e.sw_overflow_sort,[A,N,P,M,le,pe],`bg-sw-ovf`),cellRed:n(e.sw_cell_reduce_p2g_react,[A,P,M,le,pe,j,me,F],`bg-sw-cell-red`),cellFace:n(e.sw_cell_face_react,[A,N,P,fe,F,he],`bg-sw-cell-face`),nodeCol:n(e.sw_node_collect,[A,fe,me,ge],`bg-sw-node-col`),gridUpd:n(e.sw_grid_update_thermal,[A,ge,_e],`bg-sw-grid-upd`),g2p:n(e.sw_g2p_chem_update,[A,_e,fe,he,pe,j],`bg-sw-g2p`),tele:n(e.sw_telemetry_reduce,[A,j,ve],`bg-sw-tele`)}}let ye=new ArrayBuffer(r.PARAMS_BYTES),R=new Uint32Array(ye),z=new Float32Array(ye),B={cap:f,gn:m,nGrid:b,maxActive:x,precision:ie,substeps:Math.max(1,Math.min(64,Math.trunc(Number(l.substeps??r.SUBSTEPS_DEFAULT)))),flags:Math.trunc(Number(l.flags??r.FLAGS_ALL))>>>0,dt:Number.isFinite(l.dt)?l.dt:r.DT_S,gravityY:Number.isFinite(l.gravityY)?l.gravityY:-9.81,reactionRateScale:Number.isFinite(l.reactionRateScale)?Math.max(0,l.reactionRateScale):1,eaR:Number.isFinite(l.eaR)?l.eaR:2900,dHRxn:Number.isFinite(l.dHRxn)?l.dHRxn:280200,kNa:Number.isFinite(l.kNa)?l.kNa:4e5,muNa:Number.isFinite(l.muNa)?l.muNa:15e4,kWater:Number.isFinite(l.kWater)?l.kWater:15e4,rH2:Number.isFinite(l.rH2)?l.rH2:4124.2,rSteam:Number.isFinite(l.rSteam)?l.rSteam:461.5,thermalCondScale:Number.isFinite(l.thermalCondScale)?Math.max(0,l.thermalCondScale):1,tMeltNa:Number.isFinite(l.tMeltNa)?l.tMeltNa:370.95,lFusNa:Number.isFinite(l.lFusNa)?l.lFusNa:113e3,tBoilW:Number.isFinite(l.tBoilW)?l.tBoilW:373.15,lVapW:Number.isFinite(l.lVapW)?l.lVapW:2257e3,tAmbient:Number.isFinite(l.tAmbient)?l.tAmbient:293.15,tauYNa:Number.isFinite(l.tauYNa)?l.tauYNa:25e3,aRxn:Number.isFinite(l.aRxn)?l.aRxn:18e4,drag:Number.isFinite(l.drag)?Math.max(0,l.drag):.15,paramsDirty:!0,simTimeS:0,totalSubsteps:0,stepCount:0,computePassesEncoded:0,innerLoopFences:0,perFrameAllocations:0,paramUploads:0,pSoaReadbacks:0,telemetryReadbacks:0,disposed:!1},be=Promise.resolve();function xe(e){let t=be.then(e,e);return be=t.catch(()=>{}),t}async function Se(e){if(B.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);if(u(e))throw Error(`[ulg2-sw] WGSL failed scalar workgroup hygiene validation`);let n=d(e),r=typeof performance<`u`?performance.now():Date.now(),a=typeof t.pushErrorScope==`function`&&typeof t.popErrorScope==`function`,o=!1;a&&(t.pushErrorScope(`validation`),o=!0);try{let a=Object.create(null),s=[];for(let e of i){let r=t.createShaderModule({code:n[e],label:`${e}-mod`});s.push({entryPoint:e,mod:r})}let l=await Promise.all(s.map(async({entryPoint:e,mod:t})=>({entryPoint:e,errs:((typeof t.getCompilationInfo==`function`?await t.getCompilationInfo():{messages:[]}).messages||[]).filter(e=>e.type===`error`)})));if(B.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);let u=[];for(let{entryPoint:e,errs:t}of l)for(let n of t)u.push(`${e}:${n.lineNum}:${n.linePos}: ${n.message}`);if(u.length>0)throw Error(`[ulg2-sw] WGSL compilation error(s): ${u.slice(0,4).join(` | `)}`);for(let{entryPoint:e,mod:n}of s)if(B.disposed||(a[e]=typeof t.createComputePipelineAsync==`function`?await t.createComputePipelineAsync({label:e,layout:`auto`,compute:{module:n,entryPoint:e}}):t.createComputePipeline({label:e,layout:`auto`,compute:{module:n,entryPoint:e}}),B.disposed))throw Error(`[ulg2-sw] Engine has been disposed`);let d=L(a),f=null;if(o&&(o=!1,f=await t.popErrorScope()),B.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);if(f)throw Error(`[ulg2-sw] WebGPU pipeline validation error: ${f.message||f}`);return{pipes:a,bindGroups:d,pipelineMs:(typeof performance<`u`?performance.now():Date.now())-r,wgslHash:c(e),wgslBytes:e.length}}catch(e){if(o){o=!1;try{await t.popErrorScope()}catch{}}throw e}}let V;try{V=await xe(()=>Se(ae))}catch(e){for(let e of oe)try{e.destroy()}catch{}throw e}function Ce(){let e=r.DOMAIN_M/m,t=m/r.DOMAIN_M;R[0]=f,R[1]=B.substeps,R[2]=m,R[3]=B.flags,z[4]=B.dt,z[5]=e,z[6]=t,z[7]=B.gravityY,z[8]=r.DOMAIN_M,z[9]=r.DOMAIN_M,z[10]=r.DOMAIN_M,z[11]=B.reactionRateScale,z[12]=B.eaR,z[13]=B.dHRxn,z[14]=B.kNa,z[15]=B.muNa,z[16]=B.kWater,z[17]=B.rH2,z[18]=B.rSteam,z[19]=B.thermalCondScale,z[20]=B.tMeltNa,z[21]=B.lFusNa,z[22]=B.tBoilW,z[23]=B.lVapW,z[24]=B.tAmbient,z[25]=B.tauYNa,z[26]=B.aRxn,z[27]=B.drag,R[28]=0,R[29]=0,R[30]=x,R[31]=0}function H(){return B.paramsDirty?(Ce(),t.queue.writeBuffer(A,0,ye),B.paramsDirty=!1,B.paramUploads+=1,!0):!1}let U=null,we=0,Te=0,Ee=0,W=null,G=null;function De(e={}){if(B.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);Ee+=1;let n=h(f,e);return U=n.initialStats,we=n.nWater,Te=n.nSodium,t.queue.writeBuffer(j,0,n.soa),B.simTimeS=0,B.totalSubsteps=0,B.stepCount=0,B.paramsDirty=!0,H(),G={...U,simTimeS:0,totalSubsteps:0,relMassErr:0,relElemNaErr:0,relElemHErr:0,relElemOErr:0,hashLo:0,hashHi:0,gpuHashHex:`0000000000000000`,activeParticles:f,pSoaReadbacks:0},n}l.autoSeed===!1?H():De(l.seedOpts||{});function Oe(e={}){if(B.disposed)return;let t=!1,n=(n,r=-1/0,i=1/0)=>{if(e[n]!==void 0&&Number.isFinite(Number(e[n]))){let a=s(Number(e[n]),r,i);B[n]!==a&&(B[n]=a,t=!0)}};if(n(`dt`,1e-5,.01),n(`gravityY`,-100,100),n(`reactionRateScale`,0,20),n(`thermalCondScale`,0,20),n(`drag`,0,20),n(`aRxn`,0,1e8),n(`eaR`,100,5e4),e.substeps!==void 0&&Number.isFinite(Number(e.substeps))){let n=Math.max(1,Math.min(64,Math.trunc(Number(e.substeps))));B.substeps!==n&&(B.substeps=n,t=!0)}if(e.flags!==void 0){let n=Math.trunc(Number(e.flags))>>>0;B.flags!==n&&(B.flags=n,t=!0)}t&&(B.paramsDirty=!0)}function ke(e,t,n){let r=V.pipes,i=V.bindGroups;for(let n=0;n<t;n+=1)e.setPipeline(r.sw_cell_clear),e.setBindGroup(0,i.clear),e.dispatchWorkgroups(ee,1,1),e.setPipeline(r.sw_cell_count),e.setBindGroup(0,i.count),e.dispatchWorkgroups(S,1,1),e.setPipeline(r.sw_scan_blocks),e.setBindGroup(0,i.scanB),e.dispatchWorkgroups(C,1,1),e.setPipeline(r.sw_scan_tops),e.setBindGroup(0,i.scanT),e.dispatchWorkgroups(C,1,1),e.setPipeline(r.sw_scatter_sort),e.setBindGroup(0,i.scatter),e.dispatchWorkgroups(S,1,1),e.setPipeline(r.sw_overflow_sort),e.setBindGroup(0,i.ovf),e.dispatchWorkgroups(w,1,1),e.setPipeline(r.sw_cell_reduce_p2g_react),e.setBindGroup(0,i.cellRed),e.dispatchWorkgroupsIndirect(N,0),e.setPipeline(r.sw_cell_face_react),e.setBindGroup(0,i.cellFace),e.dispatchWorkgroups(T,1,1),e.setPipeline(r.sw_node_collect),e.setBindGroup(0,i.nodeCol),e.dispatchWorkgroups(E,E,E),e.setPipeline(r.sw_grid_update_thermal),e.setBindGroup(0,i.gridUpd),e.dispatchWorkgroups(E,E,E),e.setPipeline(r.sw_g2p_chem_update),e.setBindGroup(0,i.g2p),e.dispatchWorkgroups(S,1,1);n&&(e.setPipeline(r.sw_telemetry_reduce),e.setBindGroup(0,i.tele),e.dispatchWorkgroups(1,1,1))}function Ae(e,t=B.substeps,n={}){if(B.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);let i=Math.max(0,Math.trunc(Number(t))),a=!!n.includeTelemetry,o=!!n.copyTelemetry&&!W;if(i===0&&!a)return{simTimeS:B.simTimeS,totalSubsteps:B.totalSubsteps,telemetryCopied:!1};H();let s=e.beginComputePass({label:`sw-step-pass`});return ke(s,i,a),s.end(),o&&a&&e.copyBufferToBuffer(ve,0,I,0,r.TELEMETRY_BYTES),B.simTimeS+=i*B.dt,B.totalSubsteps+=i,B.stepCount+=1,B.computePassesEncoded+=1,{simTimeS:B.simTimeS,totalSubsteps:B.totalSubsteps,telemetryCopied:o&&a}}async function je(e=1,n=B.substeps,r={}){if(B.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);let i=Math.max(1,Math.trunc(Number(e))),a=Math.max(1,Math.trunc(Number(n))),o=i*a,s=!!r.includeTelemetry,c=r.waitCompletion!==!1;H();let l=t.createCommandEncoder({label:`sw-burst-enc`}),u=l.beginComputePass({label:`sw-burst-pass`});return ke(u,o,s),u.end(),t.queue.submit([l.finish()]),B.simTimeS+=o*B.dt,B.totalSubsteps+=o,B.stepCount+=i,B.computePassesEncoded+=1,c&&typeof t.queue.onSubmittedWorkDone==`function`&&await t.queue.onSubmittedWorkDone(),{simTimeS:B.simTimeS,totalSubsteps:B.totalSubsteps,steps:i,substepsPerStep:a}}async function Me(){B.disposed||typeof t.queue.onSubmittedWorkDone==`function`&&await t.queue.onSubmittedWorkDone()}async function Ne({alreadyCopied:e=!1,waitIfInFlight:n=!1,runReduce:i}={}){if(B.disposed)return G;if(W){if(!n)return G;for(;W;){try{await W}catch{}if(B.disposed)return G}}let a=Ee,s=(async()=>{let n=i!==!1&&!e;if(!e){H();let e=t.createCommandEncoder({label:`sw-tele-enc`});if(n){let t=e.beginComputePass({label:`sw-tele-pass`});t.setPipeline(V.pipes.sw_telemetry_reduce),t.setBindGroup(0,V.bindGroups.tele),t.dispatchWorkgroups(1,1,1),t.end()}e.copyBufferToBuffer(ve,0,I,0,r.TELEMETRY_BYTES),t.queue.submit([e.finish()])}let s=!1;try{if(await I.mapAsync(o,0,r.TELEMETRY_BYTES),s=!0,B.disposed)return G;let e=I.getMappedRange(0,r.TELEMETRY_BYTES).slice(0);return I.unmap(),s=!1,B.disposed||a!==Ee?G:(B.telemetryReadbacks+=1,G={..._(e,U),simTimeS:B.simTimeS,totalSubsteps:B.totalSubsteps,pSoaReadbacks:B.pSoaReadbacks},G)}catch(e){if(B.disposed||a!==Ee)return G;throw e}finally{if(s&&!B.disposed)try{I.unmap()}catch{}}})();W=s;try{return await s}finally{W===s&&(W=null)}}async function Pe(e={}){if(B.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);for(;W;){try{await W}catch{}if(B.disposed)throw Error(`[ulg2-sw] Engine has been disposed`)}let n=e.computeSha256!==!1,i=r.SOA_BYTES_PER_PARTICLE*f,s=t.createBuffer({size:i,usage:a.MAP_READ|a.COPY_DST,label:`sw-bench-soa-read`}),c=t.createBuffer({size:16,usage:a.MAP_READ|a.COPY_DST,label:`sw-bench-meta-read`}),l,u=new Promise(e=>{l=e});W=u;let d=!1;try{H();let e=t.createCommandEncoder({label:`sw-bench-read-enc`}),a=e.beginComputePass({label:`sw-bench-tele-pass`});if(a.setPipeline(V.pipes.sw_telemetry_reduce),a.setBindGroup(0,V.bindGroups.tele),a.dispatchWorkgroups(1,1,1),a.end(),e.copyBufferToBuffer(j,0,s,0,i),e.copyBufferToBuffer(N,0,c,0,16),e.copyBufferToBuffer(ve,0,I,0,r.TELEMETRY_BYTES),t.queue.submit([e.finish()]),await Promise.all([s.mapAsync(o,0,i),c.mapAsync(o,0,16),I.mapAsync(o,0,r.TELEMETRY_BYTES).then(()=>{d=!0})]),B.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);let l=s.getMappedRange(0,i).slice(0),u=c.getMappedRange(0,16).slice(0),p=I.getMappedRange(0,r.TELEMETRY_BYTES).slice(0);s.unmap(),c.unmap(),I.unmap(),d=!1,B.pSoaReadbacks+=1,B.telemetryReadbacks+=1;let m=new Float32Array(l),h=new Uint32Array(u),v=g(f,m),b=_(p,U),x=n?await y(new Uint8Array(l)):null,ee=0,S=0,C=0,w=0;return U&&U.mTot>0&&(ee=Math.abs(v.mSpeciesSum-U.mTot)/U.mTot,S=Math.abs(v.elemNa-U.elemNa)/U.elemNa,C=Math.abs(v.elemH-U.elemH)/U.elemH,w=Math.abs(v.elemO-U.elemO)/U.elemO),{simTimeS:B.simTimeS,totalSubsteps:B.totalSubsteps,activeCells:h[0],overflowFlag:h[3],host:{...v,relMassErr:ee,relElemNaErr:S,relElemHErr:C,relElemOErr:w},gpu:b,sha256:x}}finally{if(d&&!B.disposed)try{I.unmap()}catch{}W===u&&(W=null),l();try{s.destroy()}catch{}try{c.destroy()}catch{}}}async function Fe(e,t=B.precision){return xe(async()=>{if(B.disposed)return{ok:!1,error:`Engine has been disposed`};let n=t===`sf64`?`sf64`:`f32`,r=typeof performance<`u`?performance.now():Date.now();try{p(e);let t=await re();if(B.disposed)return{ok:!1,precision:B.precision,error:`Engine has been disposed`};let i=v(t,e,n),a=await Se(i.wgsl);if(B.disposed)return{ok:!1,precision:B.precision,error:`Engine has been disposed`};V=a,B.precision=n;let o=(typeof performance<`u`?performance.now():Date.now())-r;return{ok:!0,precision:n,compileMs:i.compileMs,pipelineMs:a.pipelineMs,totalMs:o,wgslBytes:i.wgslBytes,wgslHash:i.wgslHash,abiVersion:i.abiVersion}}catch(e){return{ok:!1,precision:B.precision,error:String(e&&e.message?e.message:e),totalMs:(typeof performance<`u`?performance.now():Date.now())-r}}})}async function Ie(e,t=B.precision){return xe(async()=>{if(B.disposed)return{ok:!1,error:`Engine has been disposed`};let n=t===`sf64`?`sf64`:`f32`;try{let t=await Se(e);return B.disposed?{ok:!1,precision:B.precision,error:`Engine has been disposed`}:(V=t,B.precision=n,{ok:!0,precision:n,pipelineMs:t.pipelineMs,wgslBytes:t.wgslBytes,wgslHash:t.wgslHash})}catch(e){return{ok:!1,precision:B.precision,error:String(e&&e.message?e.message:e)}}})}function Le(){if(!B.disposed){B.disposed=!0,Ee+=1;try{I.unmap()}catch{}for(let e of oe)try{e.destroy()}catch{}oe.length=0,V=null}}return{schema:n,cap:f,getParticleSoaBuffer:()=>j,getParamsBuffer:()=>A,getTelemetryBuffer:()=>ve,getInitialStats:()=>U,getLastTelemetry:()=>G,getParams:()=>({dt:B.dt,substeps:B.substeps,reactionRateScale:B.reactionRateScale,thermalCondScale:B.thermalCondScale,flags:B.flags,gravityY:B.gravityY,drag:B.drag,precision:B.precision}),setParams:Oe,reset:De,encodeStep:Ae,stepBurst:je,drain:Me,readTelemetry:Ne,readbackConservationAndHash:Pe,recompileEskSource:Fe,swapWgslSource:Ie,getStats:()=>({schema:n,cap:B.cap,nWater:we,nSodium:Te,precision:B.precision,gn:B.gn,nGrid:B.nGrid,maxActive:B.maxActive,maxBufferBytes:D,maxBufferMiB:+(D/(1024*1024)).toFixed(2),totalGpuBytes:se,totalGpuMiB:+(se/(1024*1024)).toFixed(2),simTimeS:B.simTimeS,totalSubsteps:B.totalSubsteps,stepCount:B.stepCount,computePassesEncoded:B.computePassesEncoded,innerLoopFences:B.innerLoopFences,perFrameAllocations:B.perFrameAllocations,paramUploads:B.paramUploads,pSoaReadbacks:B.pSoaReadbacks,telemetryReadbacks:B.telemetryReadbacks,activeWgslHash:V?V.wgslHash:null,disposed:B.disposed}),dispose:Le}}var x=!0;function ee(){return x?{emitterUrl:new URL(`../../service-assets/eshkol/ulg_sodium_water_emitter.mjs`,document.baseURI).href,wgslF32Url:new URL(`../../service-assets/eshkol/sodium_water_f32.wgsl`,document.baseURI).href,wgslSf64Url:new URL(`../../service-assets/eshkol/sodium_water_sf64.wgsl`,document.baseURI).href,eskUrl:new URL(`../../service-assets/eshkol/sodium_water_multimat.esk`,document.baseURI).href}:{emitterUrl:new URL(``+new URL(`ulg_sodium_water_emitter-N9fOU2sc.mjs`,import.meta.url).href,``+import.meta.url).href,wgslF32Url:new URL(``+new URL(`sodium_water_f32-DFxwf_dt.wgsl`,import.meta.url).href,``+import.meta.url).href,wgslSf64Url:new URL(``+new URL(`sodium_water_sf64-BP2c12hg.wgsl`,import.meta.url).href,``+import.meta.url).href,eskUrl:new URL(`data:application/octet-stream;base64,OzsgPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PQo7OyBVTEcgMi4wIFBoYXNlIDEwQSDigJQgQ2Fub25pY2FsIE11bHRpLU1hdGVyaWFsIFJlYWN0aW5nIFNvZGl1bS1XYXRlciBQaHlzaWNzCjs7IEZpbGU6IHVsZy1jb3JlL29wZXJhdG9ycy9zb2RpdW1fd2F0ZXJfbXVsdGltYXQuZXNrCjs7Cjs7IFNpbmdsZSBzb3VyY2Ugb2YgdHJ1dGggY29uc3VtZWQgYnk6Cjs7ICAgMS4gTmF0aXZlIEVzaGtvbCBMTFZNIGNvbXBpbGVyIChgZXNoa29sLXJ1biAtcmApIGZvciBkaXJlY3QgQ1BVIHJlZmVyZW5jZQo7OyAgIDIuIFVMRyB6ZXJvLUxMVk0gQzk5IExhdy1LZXJuZWwgRW1pdHRlciAoYGVzaGtvbF9zb2RpdW1fd2F0ZXJfZW1pdHRlci5jYCkKOzsgICAgICAtPiBXZWJHUFUgV0dTTCAoZjMyICsgNTMtYml0IElFRUUtNzU0IHNmNjQpCjs7ICAgICAgLT4gQXBwbGUgTWV0YWwgU2hhZGluZyBMYW5ndWFnZSAoTVNMIDMuMCkKOzsgICAgICAtPiBOVklESUEgQ1VEQSAoZjMyICsgbmF0aXZlIGhhcmR3YXJlIGY2NCkKOzsgICAgICAtPiBWdWxrYW4gMS4zIEdMU0wgNDUwIC8gU1BJUi1WIChmMzIgKyBuYXRpdmUgZnA2NCkKOzsgICAgICAtPiBQb3J0YWJsZSBDOTkgKGAtZmZwLWNvbnRyYWN0PW9mZmApIHJlZmVyZW5jZSBoZWFkZXIKOzsKOzsgRXhhY3QgTklTVC1KQU5BRiBTUkQgNjkgU3RvaWNoaW9tZXRyeSAmIFRoZXJtb2NoZW1pc3RyeToKOzsgICAyIE5hKHMvbCkgKyAyIEgyTyhsKSAtPiAyIE5hT0gocy9hcSkgKyBIMihnKSwgIERlbHRhSF9yeG4gPSAtMjgwLDIwMCBKL21vbAo7OyAgIE1fTmEgICA9IDAuMDIyOTg5Nzcga2cvbW9sICAgKDIgKiBNX05hICAgPSAwLjA0NTk3OTU0IGtnKQo7OyAgIE1fSDJPICA9IDAuMDE4MDE1Mjgga2cvbW9sICAgKDIgKiBNX0gyTyAgPSAwLjAzNjAzMDU2IGtnKQo7OyAgIE1fTmFPSCA9IDAuMDM5OTk3MTEga2cvbW9sICAgKDIgKiBNX05hT0ggPSAwLjA3OTk5NDIyIGtnKQo7OyAgIE1fSDIgICA9IDAuMDAyMDE1ODgga2cvbW9sICAgKDEgKiBNX0gyICAgPSAwLjAwMjAxNTg4IGtnKQo7OyAgIEV4YWN0IG1hc3MgYmFsYW5jZTogMipNX05hICsgMipNX0gyTyA9IDAuMDgyMDEwMTAgPSAyKk1fTmFPSCArIE1fSDIKOzsgPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PQoKOzsgMS4gQXJyaGVuaXVzIHJlYWN0aW9uIHJhdGUgayhUKSA9IEFfcnhuICogZXhwKC1FYV9SIC8gbWF4KFRfaywgMjAwLjApKQo7OyAgICBDbGFtcGVkIGV4cG9uZW50IFstNjAsIDQwXSBndWFyYW50ZWVzIHplcm8gb3ZlcmZsb3cvdW5kZXJmbG93IE5hTi9JbmYuCihkZWZpbmUgKHN3LWFycmhlbml1cy1yYXRlIFRfayBBX3J4biBFYV9SKQogIChsZXQqICgodF9zYWZlIChtYXggVF9rIDIwMC4wKSkKICAgICAgICAgKGFyZyAobWF4IC02MC4wIChtaW4gNDAuMCAoLSAoLyBFYV9SIHRfc2FmZSkpKSkpKQogICAgKCogQV9yeG4gKGV4cCBhcmcpKSkpCgo7OyAyLiBXZWFrbHkgY29tcHJlc3NpYmxlIGxpcXVpZCB3YXRlciBUYWl0IEVPUzoKOzsgICAgUF90YWl0KEosIEtfdykgPSAoS193IC8gNy4wKSAqICgoMS4wIC8gY2xhbXAoSiwgMC41LCAyLjApKV43IC0gMS4wKQooZGVmaW5lIChzdy13YXRlci10YWl0LXByZXNzdXJlIEogS193KQogIChsZXQqICgoal9jbGFtcGVkIChtaW4gMi4wIChtYXggMC41IEopKSkpCiAgICAoKiAoLyBLX3cgNy4wKSAoLSAoZXhwdCAoLyAxLjAgal9jbGFtcGVkKSA3LjApIDEuMCkpKSkKCjs7IDMuIFNvbGlkL21vbHRlbiBzb2RpdW0gTmVvLUhvb2tlYW4gaXNvdHJvcGljIEtpcmNoaG9mZiBwcmVzc3VyZSB0ZXJtOgo7OyAgICBQX25hKEosIEtfbmEpID0gS19uYSAqIChKIC0gMS4wKSAqIEoKOzsgICAgRXhhY3Qgc3ltYm9saWMgZGVyaXZhdGl2ZSBkUC9kSiA9IEtfbmEgKiAoMipKIC0gMSkgZGVyaXZlZCB2aWEgRXNoa29sIEFELgooZGVmaW5lIChzdy1zb2RpdW0taXNvLXByZXNzdXJlIEogS19uYSkKICAoKiBLX25hICgqICgtIEogMS4wKSBKKSkpCgo7OyA0LiBJZGVhbCBnYXMgZXF1YXRpb24gb2Ygc3RhdGUgZm9yIGV4cGxvc2l2ZSBIMiBhbmQgc3RlYW0gZXhwYW5zaW9uOgo7OyAgICBQX2dhcyhyaG9fZywgUl9zcGVjLCBUX2spID0gcmhvX2cgKiBSX3NwZWMgKiBUX2sKKGRlZmluZSAoc3ctZ2FzLWlkZWFsLXByZXNzdXJlIHJob19nIFJfc3BlYyBUX2spCiAgKCogcmhvX2cgKCogUl9zcGVjIFRfaykpKQoKOzsgNS4gRWZmZWN0aXZlIHRoZXJtYWwgZGlmZnVzaXZpdHkgYWxwaGEgPSBrX3RoIC8gbWF4KHJobyAqIGNwLCAxLjApCihkZWZpbmUgKHN3LXRoZXJtYWwtZGlmZnVzaXZpdHkga190aCByaG8gY3ApCiAgKC8ga190aCAobWF4ICgqIHJobyBjcCkgMS4wKSkpCgo7OyA2LiBTZWNvbmRhcnkgSDIgc3VyZmFjZSBpZ25pdGlvbiBmbGFyZSB0aGVybWFsIGFjdGl2YXRpb24gYWJvdmUgVF9pZ24gKDgyMCBLKQo7OyAgICBTbW9vdGggQzEgcXVhZHJhdGljIHJhbXAgaW4gW1RfaWduLCBUX2lnbiArIDI1MCBLXSwgemVybyBmb3IgVF9rIDw9IFRfaWduLgooZGVmaW5lIChzdy1oMi1mbGFyZS1yYXRlIFRfayBUX2lnbiBBX2ZsYXJlKQogIChsZXQqICgoZXhjZXNzIChtYXggMC4wICgtIFRfayBUX2lnbikpKQogICAgICAgICAodSAobWluIDEuMCAoLyBleGNlc3MgMjUwLjApKSkpCiAgICAoKiBBX2ZsYXJlICgqIHUgdSkpKSkKCjs7IE5hdGl2ZSBFc2hrb2wgc2VsZi1jaGVjayB3aGVuIGV4ZWN1dGVkIHZpYSBgZXNoa29sLXJ1biAtcmAKKGRlZmluZSAoc3ctbGF3LXNlbGYtY2hlY2spCiAgKGxldCogKChtX25hIDAuMDIyOTg5NzcpCiAgICAgICAgIChtX2gybyAwLjAxODAxNTI4KQogICAgICAgICAobV9uYW9oIDAuMDM5OTk3MTEpCiAgICAgICAgIChtX2gyIDAuMDAyMDE1ODgpCiAgICAgICAgIChsaHMgKCsgKCogMi4wIG1fbmEpICgqIDIuMCBtX2gybykpKQogICAgICAgICAocmhzICgrICgqIDIuMCBtX25hb2gpIG1faDIpKQogICAgICAgICAoc3RvaWNoX2VyciAoYWJzICgtIGxocyByaHMpKSkKICAgICAgICAgKGsyOTUgKHN3LWFycmhlbml1cy1yYXRlIDI5NS4wIDEuOGU1IDI5MDAuMCkpCiAgICAgICAgIChrODAwIChzdy1hcnJoZW5pdXMtcmF0ZSA4MDAuMCAxLjhlNSAyOTAwLjApKQogICAgICAgICAocHcgKHN3LXdhdGVyLXRhaXQtcHJlc3N1cmUgMC45NSAxLjVlNSkpCiAgICAgICAgIChwbmEgKHN3LXNvZGl1bS1pc28tcHJlc3N1cmUgMC45NSA0LjBlNSkpCiAgICAgICAgIChwZyAoc3ctZ2FzLWlkZWFsLXByZXNzdXJlIDAuMTUgNDEyNC4yIDgwMC4wKSkKICAgICAgICAgKGFscGhhX3RoIChzdy10aGVybWFsLWRpZmZ1c2l2aXR5IDAuNiAxMDAwLjAgNDE4NC4wKSkKICAgICAgICAgKGZsX2NvbGQgKHN3LWgyLWZsYXJlLXJhdGUgNjAwLjAgODIwLjAgMS4wKSkKICAgICAgICAgKGZsX2hvdCAoc3ctaDItZmxhcmUtcmF0ZSAxMDcwLjAgODIwLjAgMS4wKSkpCiAgICAoZGlzcGxheSAiRVNIS09MX1NXX0NIRUNLIHN0b2ljaF9lcnI9IikKICAgIChkaXNwbGF5IHN0b2ljaF9lcnIpCiAgICAoZGlzcGxheSAiIGsyOTU9IikKICAgIChkaXNwbGF5IGsyOTUpCiAgICAoZGlzcGxheSAiIGs4MDA9IikKICAgIChkaXNwbGF5IGs4MDApCiAgICAoZGlzcGxheSAiIHB3PSIpCiAgICAoZGlzcGxheSBwdykKICAgIChkaXNwbGF5ICIgcG5hPSIpCiAgICAoZGlzcGxheSBwbmEpCiAgICAoZGlzcGxheSAiIHBnPSIpCiAgICAoZGlzcGxheSBwZykKICAgIChkaXNwbGF5ICIgYWxwaGFfdGg9IikKICAgIChkaXNwbGF5IGFscGhhX3RoKQogICAgKGRpc3BsYXkgIiBmbF9jb2xkPSIpCiAgICAoZGlzcGxheSBmbF9jb2xkKQogICAgKGRpc3BsYXkgIiBmbF9ob3Q9IikKICAgIChkaXNwbGF5IGZsX2hvdCkKICAgIChuZXdsaW5lKSkpCgooc3ctbGF3LXNlbGYtY2hlY2spCg==`,``+import.meta.url).href}}var S=`;; Canonical Multi-Material Reacting Sodium-Water Physics (NIST-JANAF SRD 69)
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
`,C=`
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
`,w=`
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
`,T=`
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
`;function E(e,t,n,r){let i=1/Math.tan(e*.5),a=1/(n-r),o=new Float32Array(16);return o[0]=i/Math.max(t,.01),o[5]=i,o[10]=r*a,o[11]=-1,o[14]=r*n*a,o}function te(e,t,n){let r=e[0]-t[0],i=e[1]-t[1],a=e[2]-t[2],o=Math.hypot(r,i,a)||1;r/=o,i/=o,a/=o;let s=n[1]*a-n[2]*i,c=n[2]*r-n[0]*a,l=n[0]*i-n[1]*r,u=Math.hypot(s,c,l)||1;s/=u,c/=u,l/=u;let d=i*l-a*c,f=a*s-r*l,p=r*c-i*s,m=new Float32Array(16);return m[0]=s,m[1]=d,m[2]=r,m[3]=0,m[4]=c,m[5]=f,m[6]=i,m[7]=0,m[8]=l,m[9]=p,m[10]=a,m[11]=0,m[12]=-(s*e[0]+c*e[1]+l*e[2]),m[13]=-(d*e[0]+f*e[1]+p*e[2]),m[14]=-(r*e[0]+i*e[1]+a*e[2]),m[15]=1,{view:m,right:[s,c,l],up:[d,f,p]}}function ne(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];for(let t=0;t<4;t+=1)n[r*4+t]=e[0+t]*i+e[4+t]*a+e[8+t]*o+e[12+t]*s}return n}function re(){let e=[],t=(t,n,r,i,a,o,s)=>{e.push(t,n,r,s,i,a,o,s)};for(let e=0;e<=6;e+=1){let n=e*.5,r=+(e===0||e===6);t(n,0,0,n,0,3,r),t(0,0,n,3,0,n,r)}let n=[[0,0],[3,0],[3,3],[0,3]];for(let[e,r]of n)t(e,0,r,e,3,r,1);for(let e=0;e<4;e+=1){let[r,i]=n[e],[a,o]=n[(e+1)%4];t(r,3,i,a,3,o,1)}let r=.24;for(let[e,i]of n){let n=e===0?r:-.24,a=i===0?r:-.24;t(e,1,i,e+n,1,i,2),t(e,1,i,e,1,i+a,2),t(e,2,i,e+n,2,i,3),t(e,2,i,e,2,i+a,3)}return new Float32Array(e)}function ie(e){return Number.isFinite(e)?e===0?`0.00e+0`:e.toExponential(2):`NaN`}function ae(e){return Number.isFinite(e)?e===0?`0`:e.toExponential(1):`NaN`}function oe(e){let t=.056*(1e4/Math.max(e,1e3))**.3;return Math.max(.018,Math.min(.068,t))}async function D(e){try{let t=await fetch(e,{credentials:`same-origin`});return t.ok?await t.text():null}catch{return null}}async function se(){let e=e=>document.getElementById(e),n=e(`sw-canvas`),i=e(`sw-error-banner`),a=e(`sw-error-banner-msg`),o=e(`sw-error-dismiss-btn`),s=e(`hud-adapter`),c=e(`hud-mode`),l=e(`hud-buf`),u=e(`kpi-fps`),d=e(`kpi-sim-hz`),f=e(`kpi-rt`),p=e(`kpi-time`),m=e(`kpi-tmax`),h=e(`kpi-naoh`),g=e(`kpi-h2`),_=e(`kpi-steam`),v=e(`kpi-plume`),y=e(`kpi-dm`),x=e(`kpi-elem`),se=e(`kpi-readback`),ce=e(`btn-play`),O=e(`btn-step`),k=e(`btn-reset`),A=e(`btn-theme`),j=e(`rng-rate`),le=e(`val-rate`),M=e(`sw-esk-source`),ue=e(`sw-esk-compile-btn`),de=e(`sw-esk-reset-btn`),N=e(`sw-esk-status`),P=e(`sw-esk-summary-badge`),fe=Array.from(document.querySelectorAll(`.cap-btn`)),pe=Array.from(document.querySelectorAll(`.prec-btn`)),me=Array.from(document.querySelectorAll(`.rate-preset`)),F=new AbortController;function he(e){i&&(a?a.textContent=e:i.textContent=e,i.classList.add(`visible`))}function ge(){i&&i.classList.remove(`visible`)}function _e(e,t){let n=String(t&&t.message?t.message:t);N&&(N.textContent=`${e}: ${n}`,N.className=`status-badge err`),P&&(P.textContent=`${e} (prior pipeline active)`,P.className=`status-badge err`)}if(o&&o.addEventListener(`click`,ge,{signal:F.signal}),!navigator.gpu){he(`WebGPU is unavailable in this browser. Please enable WebGPU (Chrome / Edge / Safari Technology Preview).`),window.__ULG_SODIUM_WATER_LAB__=Object.freeze({ready:!1,error:`WebGPU unavailable`});return}let ve=ee(),I=[],L=null,ye=`WebGPU GPU`;try{let e=null;for(let t=0;t<10&&!e;t+=1)e=await navigator.gpu.requestAdapter({powerPreference:`high-performance`}),!e&&t>=4&&(e=await navigator.gpu.requestAdapter()),e||await new Promise(e=>setTimeout(e,200));if(!e)throw Error(`navigator.gpu.requestAdapter() returned null`);let t=e.info||{};ye=t.description||t.device||t.architecture||t.vendor||`WebGPU GPU`,L=await e.requestDevice(),L.addEventListener(`uncapturederror`,e=>{let t=String(e?.error?.message||e?.error||`unknown WebGPU error`);I.push(t)},{signal:F.signal})}catch(e){he(`WebGPU initialization failed: ${e?.message||e}`),window.__ULG_SODIUM_WATER_LAB__=Object.freeze({ready:!1,error:String(e?.message||e)});return}s&&(s.textContent=`WebGPU: ${ye}`);let[R,z,B]=await Promise.all([D(ve.eskUrl),D(ve.wgslF32Url),D(ve.wgslSf64Url)]),be=R||S;M&&(M.value=be);let xe={f32:z||null,sf64:B||null},Se=n.getContext(`webgpu`),V=navigator.gpu.getPreferredCanvasFormat();Se.configure({device:L,format:V,alphaMode:`opaque`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC});let Ce=L.createBuffer({size:160,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:`sw-render-uniforms`}),H=new ArrayBuffer(160),U=new Float32Array(H),we=new Uint32Array(H),Te=re(),Ee=Te.length/4,W=L.createBuffer({size:Te.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,label:`sw-tank-wireframe`});L.queue.writeBuffer(W,0,Te);let G=L.createShaderModule({code:C,label:`sw-spheres-mod`}),De=L.createShaderModule({code:w,label:`sw-glow-mod`}),Oe=L.createShaderModule({code:T,label:`sw-lines-mod`}),ke=L.createRenderPipeline({label:`sw-spheres-pipe`,layout:`auto`,vertex:{module:G,entryPoint:`vs_spheres`},fragment:{module:G,entryPoint:`fs_spheres`,targets:[{format:V}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),Ae=L.createRenderPipeline({label:`sw-glow-pipe`,layout:`auto`,vertex:{module:De,entryPoint:`vs_glow`},fragment:{module:De,entryPoint:`fs_glow`,targets:[{format:V,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),je=L.createRenderPipeline({label:`sw-lines-pipe`,layout:`auto`,vertex:{module:Oe,entryPoint:`vs_lines`,buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32`}]}]},fragment:{module:Oe,entryPoint:`fs_lines`,targets:[{format:V}]},primitive:{topology:`line-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),Me=L.createBindGroup({label:`bg-sw-lines`,layout:je.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:Ce}}]}),Ne=null,Pe=0,Fe=0;function Ie(){let e=n.getBoundingClientRect(),t=Math.min(window.devicePixelRatio||1,2),r=Math.min(8192,Number(L?.limits?.maxTextureDimension2D)||8192),i=Math.min(r,Math.max(320,Math.round((e.width||1280)*t))),a=Math.min(r,Math.max(240,Math.round((e.height||680)*t)));if((n.width!==i||n.height!==a)&&(n.width=i,n.height=a),!Ne||Pe!==n.width||Fe!==n.height){if(Ne)try{Ne.destroy()}catch{}Pe=n.width,Fe=n.height,Ne=L.createTexture({size:[Pe,Fe],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT,label:`sw-depth-tex`})}}let Le=Object.freeze({yaw:.62,pitch:.28,distance:5.55,target:[1.5,1.22,1.5]}),K={yaw:Le.yaw,pitch:Le.pitch,distance:Le.distance,target:[...Le.target]},Re=null,q=1e4,J=`f32`,ze=1,Y=!0,Be=!1,X=!1,Ve=0,He=0,Ue=!1,We=be,Z=null,Ge=null,Ke=null,qe=!1,Je=Promise.resolve(),Ye=0,Xe=0;function Ze(e){qe=e;for(let t of fe)t.disabled=e;for(let t of pe)t.disabled=e;ue&&(ue.disabled=e),de&&(de.disabled=e)}function Qe(e){let t=++Ye;Xe+=1,Ze(!0);let n=Je.then(async()=>X?null:await e(t)).finally(()=>{Xe=Math.max(0,Xe-1),Xe===0&&Ze(!1)});return Je=n.catch(()=>{}),n}let $e=60,et=50,tt=performance.now(),nt=0;function rt(e,t){return t===`sf64`?e>=2e5?4:e>=5e4?10:20:20}function it(){if(!Z)return;let e=Z.getStats(),t=rt(q,J);c&&(c.textContent=`${q.toLocaleString()}p | ${J} | ${t} sub/f | rate ${ze.toFixed(2)}x`),l&&(l.textContent=`Max Buf: ${e.maxBufferMiB.toFixed(2)} MiB (< 64 MiB)`),se&&(se.textContent=`${e.pSoaReadbacks} (GPU-direct)`)}function at(e){e&&(u&&(u.textContent=`${$e.toFixed(1)} FPS`),d&&(d.textContent=`${et.toFixed(1)} Hz`),f&&(f.textContent=`${(et/50).toFixed(2)}x RT`),p&&(p.textContent=`${e.simTimeS.toFixed(3)} s`),m&&(m.textContent=`${e.tMax.toFixed(1)} K`),h&&(h.textContent=`${e.mNaoh.toFixed(3)} kg`),g&&(g.textContent=`${(e.mH2*1e3).toFixed(2)} g`),_&&(_.textContent=`${e.mSteam.toFixed(3)} kg`),v&&(v.textContent=`${e.yH2Max.toFixed(2)} m`),y&&(y.textContent=ie(e.relMassErr)),x&&(x.textContent=`${ae(e.relElemNaErr)}|${ae(e.relElemHErr)}|${ae(e.relElemOErr)}`),se&&Z&&(se.textContent=`${Z.getStats().pSoaReadbacks} (GPU-direct)`))}async function ot(e,t,n=null){return Qe(async()=>{if(X||!L)return null;let r=Z,i=null,a=null;n?a=n:!Ue&&xe[t]?i=xe[t]:a=We;let o=await b(L,{cap:e,precision:t,wgslSource:i,eskSource:a,emitterUrl:ve.emitterUrl,substeps:rt(e,t),reactionRateScale:ze});if(X||!L)return o.dispose(),null;let s=L.createBindGroup({label:`bg-sw-spheres`,layout:ke.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:Ce}},{binding:1,resource:{buffer:o.getParticleSoaBuffer()}}]}),c=L.createBindGroup({label:`bg-sw-glow`,layout:Ae.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:Ce}},{binding:1,resource:{buffer:o.getParticleSoaBuffer()}}]});if(Z=o,Ge=s,Ke=c,q=e,J=t,r){try{await r.drain()}catch{}r.dispose()}return X?(Z===o&&(Z.dispose(),Z=null),null):(ge(),it(),at(Z.getLastTelemetry()),Q(),Z.getStats())})}function st(){Ie();let e=n.width/Math.max(1,n.height),t=Math.cos(K.pitch),r=Math.sin(K.pitch),i=Math.cos(K.yaw),a=Math.sin(K.yaw),o=[K.target[0]+K.distance*t*a,K.target[1]+K.distance*r,K.target[2]+K.distance*t*i],s=E(42*Math.PI/180,e,.1,60),{view:c,right:l,up:u}=te(o,K.target,[0,1,0]),d=ne(s,c);U.set(d,0),U[16]=l[0],U[17]=l[1],U[18]=l[2],U[19]=0,U[20]=u[0],U[21]=u[1],U[22]=u[2],U[23]=0,U[24]=o[0],U[25]=o[1],U[26]=o[2],U[27]=1,Be?(U[28]=.935,U[29]=.953,U[30]=.976):(U[28]=.024,U[29]=.043,U[30]=.082),U[31]=1,U[32]=oe(q),U[33]=q,U[34]=+!!Be,U[35]=Z?Z.getStats().simTimeS:0,we[36]=q>>>0,we[37]=0,we[38]=0,we[39]=0,L.queue.writeBuffer(Ce,0,H)}function ct(e){let t=Se.getCurrentTexture(),n=Be?{r:.935,g:.953,b:.976,a:1}:{r:.024,g:.043,b:.082,a:1},r=e.beginRenderPass({label:`sw-render-3d`,colorAttachments:[{view:t.createView(),clearValue:n,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:Ne.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});r.setPipeline(je),r.setBindGroup(0,Me),r.setVertexBuffer(0,W),r.draw(Ee,1,0,0),Ge&&Z&&(r.setPipeline(ke),r.setBindGroup(0,Ge),r.draw(6,q,0,0)),Ke&&Z&&(r.setPipeline(Ae),r.setBindGroup(0,Ke),r.draw(6,q,0,0)),r.end()}function Q(){if(X||!Z)return;st();let e=L.createCommandEncoder({label:`sw-render-only-enc`});ct(e),L.queue.submit([e.finish()])}function lt(e){if(X||(Ve=requestAnimationFrame(lt),!Z||qe))return;let t=Math.max(1,Math.min(250,e-tt));tt=e;let n=1e3/t;$e=$e*.88+n*.12;let r=Y?rt(q,J):0,i=Y&&e-nt>=150;st();let a=L.createCommandEncoder({label:`sw-frame-enc`}),o=!1;if(r>0){o=Z.encodeStep(a,r,{includeTelemetry:i,copyTelemetry:i}).telemetryCopied;let e=r/20*n;et=et*.85+e*.15}if(ct(a),L.queue.submit([a.finish()]),He+=1,o){nt=e;let t=Z;t.readTelemetry({alreadyCopied:!0}).then(e=>{!X&&Z===t&&at(e)}).catch(()=>{})}else He%15==0&&at(Z.getLastTelemetry())}function $(){for(let e of fe)e.classList.toggle(`active`,Number(e.dataset.cap)===q);for(let e of pe)e.classList.toggle(`active`,e.dataset.prec===J);for(let e of me)e.classList.toggle(`active`,Math.abs(Number(e.dataset.rate)-ze)<.02);ce&&(ce.textContent=Y?`Pause`:`Play`),A&&(A.textContent=Be?`Dark Lab`:`Paper Light`),j&&(j.value=String(ze)),le&&(le.textContent=`${ze.toFixed(2)}x`)}function ut(e){let t=Math.max(0,Math.min(2.5,Number(e)));Number.isFinite(t)&&(ze=t,Z&&Z.setParams({reactionRateScale:t}),$(),it())}function dt(e){Be=e===`light`,Be?document.documentElement.setAttribute(`data-theme`,`light`):document.documentElement.removeAttribute(`data-theme`),$(),Q()}async function ft(e){let t=Math.trunc(Number(e));if(!Number.isSafeInteger(t)||t<64||t>r.MAX_SUPPORTED_CAP)throw RangeError(`Unsupported particle count: ${e}`);let n=await ot(t,J);return X||!Z?null:($(),n||Z.getStats())}async function pt(e){let t=e===`sf64`?`sf64`:`f32`;return Qe(async()=>{if(X||!Z)return null;if(t===J)return Z.getStats();let e;if(e=!Ue&&xe[t]?await Z.swapWgslSource(xe[t],t):await Z.recompileEskSource(We,t),X||!Z)return null;if(!e.ok)throw _e(`Precision switch rejected`,e.error||`Failed to switch precision`),Error(e.error||`Failed to switch precision`);return J=t,Z.setParams({substeps:rt(q,J)}),$(),it(),Q(),{...e,stats:Z.getStats()}})}async function mt(e=20){if(!Z||X)return null;let t=Math.max(1,Math.trunc(Number(e)));if(await Z.stepBurst(1,t,{waitCompletion:!0,includeTelemetry:!0}),X||!Z)return null;let n=await Z.readTelemetry({runReduce:!1,waitIfInFlight:!0});return X||!Z?null:(at(n),Q(),n)}function ht(){if(!Z||X)return null;Z.reset();let e=Z.getLastTelemetry();return at(e),Q(),e}async function gt(e,t=J){let n=typeof e==`string`?e:M?M.value:be;return Qe(async()=>{if(!Z||X)return{ok:!1,error:`Engine not initialized`};N&&(N.textContent=`Compiling .esk -> WASM -> WGSL...`,N.className=`status-badge busy`);let e=await Z.recompileEskSource(n,t);if(X||!Z)return{ok:!1,error:`App disposed`};if(e.ok){Ue=!0,We=n,J=e.precision,M&&M.value!==n&&(M.value=n);let t=`Hot-swapped ${e.precision} in ${e.compileMs.toFixed(1)} ms (${e.wgslBytes} B, #${e.wgslHash.slice(0,8)})`;N&&(N.textContent=t,N.className=`status-badge ok`),P&&(P.textContent=`Live GPU law #${e.wgslHash.slice(0,8)} (${e.compileMs.toFixed(1)} ms)`,P.className=`status-badge ok`),$(),it(),Q()}else _e(`Rejected (prior GPU pipeline kept)`,e.error);return e})}async function _t(){return Qe(async()=>{if(!Z||X)return{ok:!1,error:`Engine not initialized`};M&&(M.value=be),N&&(N.textContent=`Restoring canonical sodium_water_multimat.esk...`,N.className=`status-badge busy`);let e=xe[J]?await Z.swapWgslSource(xe[J],J):await Z.recompileEskSource(be,J);if(X||!Z)return{ok:!1,error:`App disposed`};if(e.ok){Ue=!1,We=be;let t=String(e.wgslHash||``).slice(0,8),n=Number.isFinite(e.compileMs)?`${e.compileMs.toFixed(1)} ms`:`${Number(e.pipelineMs||0).toFixed(1)} ms`;N&&(N.textContent=`Hot-swapped canonical ${e.precision} in ${n} (${e.wgslBytes} B, #${t})`,N.className=`status-badge ok`),P&&(P.textContent=`Canonical sodium_water_multimat.esk loaded (#${t})`,P.className=`status-badge ok`),$(),it(),Q()}else _e(`Reset failed (prior GPU pipeline kept)`,e.error);return e})}function vt(){return X||!Z?``:(Q(),n.toDataURL(`image/png`))}Re=t(n,{yaw:K.yaw,pitch:K.pitch,dist:K.distance,target:K.target,minDist:2,maxDist:24,minPitch:-.35,maxPitch:1.38,minTargetY:0,enablePan:!0,enableDamping:!1,onChange:e=>{K.yaw=e.yaw,K.pitch=e.pitch,K.distance=e.dist,K.target=[...e.target],Y||Q()}}),window.addEventListener(`resize`,()=>{!Y&&!X&&Z&&!qe&&Q()},{signal:F.signal});for(let e of fe)e.addEventListener(`click`,()=>{ft(Number(e.dataset.cap)).catch(e=>{Z?_e(`Particle switch failed`,e):he(String(e?.message||e))})},{signal:F.signal});for(let e of pe)e.addEventListener(`click`,()=>{pt(e.dataset.prec).catch(e=>{Z?_e(`Precision switch failed`,e):he(String(e?.message||e))})},{signal:F.signal});for(let e of me)e.addEventListener(`click`,()=>ut(Number(e.dataset.rate)),{signal:F.signal});j&&j.addEventListener(`input`,()=>ut(Number(j.value)),{signal:F.signal}),ce&&ce.addEventListener(`click`,()=>{Y=!Y,$()},{signal:F.signal}),O&&O.addEventListener(`click`,()=>{Y=!1,$(),mt(20).catch(e=>{Z?_e(`Step failed`,e):he(String(e?.message||e))})},{signal:F.signal}),k&&k.addEventListener(`click`,()=>ht(),{signal:F.signal}),A&&A.addEventListener(`click`,()=>dt(Be?`dark`:`light`),{signal:F.signal}),ue&&ue.addEventListener(`click`,()=>{gt(M?M.value:be,J).catch(()=>{})},{signal:F.signal}),de&&de.addEventListener(`click`,()=>{_t().catch(()=>{})},{signal:F.signal});function yt(){if(!X){X=!0,Re?.dispose?.(),Re=null,Ye+=1,Y=!1,Ve&&=(cancelAnimationFrame(Ve),0),F.abort(),activePointers.clear(),Z&&=(Z.dispose(),null),Ge=null,Ke=null;try{Ce.destroy()}catch{}try{W.destroy()}catch{}if(Ne){try{Ne.destroy()}catch{}Ne=null}try{Se.unconfigure?.()}catch{}if(L){try{L.destroy?.()}catch{}L=null}}}window.addEventListener(`beforeunload`,yt,{signal:F.signal});try{await ot(q,J)}catch(e){he(`Failed to initialize sodium-water GPU engine: ${e?.message||e}`),window.__ULG_SODIUM_WATER_LAB__=Object.freeze({ready:!1,error:String(e?.message||e)});return}$(),window.__ULG_SODIUM_WATER_LAB__=Object.freeze({get ready(){return!!(Z&&!X)},getTelemetry:()=>Z?Z.getLastTelemetry():null,refreshTelemetry:async()=>{if(!Z||X)return null;let e=Z,t=await e.readTelemetry({runReduce:!0,waitIfInFlight:!0});return X||Z!==e?null:(at(t),t)},getStats:()=>({...Z?Z.getStats():{},fps:+$e.toFixed(1),simHz:+et.toFixed(1),frameCounter:He,playing:Y,lightTheme:Be,adapterName:ye,gpuErrorCount:I.length,gpuErrors:[...I]}),setParticleCount:ft,setPrecision:pt,setReactionRate:ut,setPlaying:e=>(Y=!!e,$(),Y),isPlaying:()=>Y,isAnimating:()=>!!(Y&&!X&&He>0),stepOnce:mt,reset:ht,recompileEsk:gt,resetEsk:_t,capturePng:vt,setTheme:dt,isLightTheme:()=>Be,dispose:yt}),tt=performance.now(),Ve=requestAnimationFrame(lt)}se();
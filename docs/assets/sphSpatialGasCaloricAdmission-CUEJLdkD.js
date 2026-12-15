import"./src-DJU_c4Oa.js";import{$t as e,Yt as t,Zt as n,in as r}from"./sphGpuBuffers-DF2kBXnT.js";import{o as i}from"./localClosureFitCache-2ReK5NCH.js";import{i as a}from"./sphThermalGpuKernel-D-tGQgAK.js";const o=`peercompute.ulg.spatial-gas-caloric-authority.v1`,s=8,c=8,l=Object.freeze([`materialId`,`molarMassKgPerMol`,`cvJPerKgK`,`energyMinJPerKg`,`energyMaxJPerKg`,`temperatureMinK`,`temperatureMaxK`,`status`]),u=Object.freeze({READY:1,INVALID_MEMBER:2,UNKNOWN_MATERIAL:4,MOLAR_MASS_MISMATCH:8,CALORIC_STATE_MISMATCH:16,OUTSIDE_DOMAIN:32,NUMERIC_FAILURE:64}),d=1e-5,f=new WeakMap,p=e=>{throw TypeError(`Gas caloric authority: ${e}`)},m=e=>typeof e==`number`&&Number.isFinite(e)&&Number.isFinite(Math.fround(e))&&Math.fround(e)>0,h=2**-126,g=2**126,_=34028234663852886e22,v=Math.fround(8.31446261815324),y=e=>e===0||Math.abs(e)>=h,b=new ArrayBuffer(4),x=new Float32Array(b),S=new Uint32Array(b);function C(e){let t=Math.fround(e);return Number.isFinite(t)?t===0?2**-149:(x[0]=t,S[0]=t>0?S[0]+1:S[0]-1,x[0]):t}function w(e){let t=Math.fround(e);return Number.isFinite(t)?t===0?-(2**-149):(x[0]=t,S[0]=t>0?S[0]-1:S[0]+1,x[0]):t}function T(e,t=0){if(Number.isNaN(e)||Number.isNaN(t))return NaN;if(e===1/0)return 1/0;if(e===-1/0)return-1/0;if(e>_||e===_&&t>=0)return _;if(e<-34028234663852886e22||e===-34028234663852886e22&&t<0)return-1/0;let n=Math.fround(e);return n>e||n===e&&t<0?w(n):n}function E(e,t=0){if(Number.isNaN(e)||Number.isNaN(t))return NaN;if(e===1/0)return 1/0;if(e===-1/0)return-1/0;if(e>_||e===_&&t>0)return 1/0;if(e<-34028234663852886e22||e===-34028234663852886e22&&t<=0)return-34028234663852886e22;let n=Math.fround(e);return n<e||n===e&&t>0?C(n):n}function D(e,t){let n=e+t;if(!Number.isFinite(n))return n;let r=n-e;return T(n,e-(n-r)+(t-r))}function O(e,t){let n=e+t;if(!Number.isFinite(n))return n;let r=n-e;return E(n,e-(n-r)+(t-r))}const k=(e,t)=>D(e,-t),A=(e,t)=>O(e,-t);function ee(e,t){let n=e-t;if(!Number.isFinite(n))return 1/0;let r=n-e,i=e-(n-r)-(t+r);return n>=0?E(n,i):E(-n,-i)}function j(e){let t=Math.abs(e);if(!Number.isFinite(t)||t>_)return 1/0;let n=Math.fround(t);return Number.isFinite(n)?n>0?Math.max(h,2**(Math.floor(Math.log2(n))-23)):h:1/0}function M(e,t=new Set){if(e===null)return[`null`];let n=typeof e;if(n===`number`)return[`number`,Object.is(e,-0)?`-0`:String(e)];if(n===`string`||n===`boolean`)return[n,e];if(n===`undefined`)return[`undefined`];(n!==`object`||t.has(e))&&p(`cold inputs must be acyclic data`),t.add(e);let r;if(ArrayBuffer.isView(e)){let t=e instanceof Float32Array&&e.constructor===Float32Array,n=e instanceof Uint32Array&&e.constructor===Uint32Array;(!t&&!n||typeof SharedArrayBuffer<`u`&&e.buffer instanceof SharedArrayBuffer)&&p(`cold arrays must be ordinary Float32Array or Uint32Array storage`),r=[t?`Float32Array`:`Uint32Array`,Array.from(new Uint8Array(e.buffer,e.byteOffset,e.byteLength))]}else{let n=Object.getPrototypeOf(e);n!==Object.prototype&&n!==Array.prototype&&n!==null&&p(`cold metadata must be plain data`);let i=Reflect.ownKeys(e);i.some(e=>typeof e!=`string`)&&p(`symbol cold metadata is unsupported`),r=[Array.isArray(e)?`array`:`object`,i.sort().map(n=>{let r=Object.getOwnPropertyDescriptor(e,n);return Object.hasOwn(r,`value`)||p(`cold data accessors are not authority`),[n,M(r.value,t)]})]}return t.delete(e),r}const N=e=>JSON.stringify(M(e)),P=(e,t)=>e.length>=t.length&&t.every((t,n)=>Object.is(e[n],t));function F(e){(e?.schema!==`peercompute.ulg.sph-gpu-thermal-material-table.v1`||!Number.isSafeInteger(e.materialCount)||e.materialCount<=0||!Number.isSafeInteger(e.segmentCount)||e.segmentCount<=0||!(e.records instanceof Float32Array)||!(e.segments instanceof Float32Array)||e.records.length!==e.materialCount*8||e.segments.length!==e.segmentCount*12||e.recordStrideFloats!==8||e.segmentStrideFloats!==12||!Array.isArray(e.metadata)||e.metadata.length!==e.materialCount||!Array.isArray(e.segmentMetadata)||e.segmentMetadata.length!==e.segmentCount)&&p(`complete actual thermal rows and metadata required`);let t=new Set;for(let n=0;n<e.materialCount;n+=1){let r=e.records.subarray(n*8,n*8+8);(!r.every(Number.isFinite)||!Number.isInteger(r[0])||r[0]<1||r[0]>16777215||t.has(r[0])||!Number.isInteger(r[1])||!Number.isInteger(r[2])||r[1]<0||r[2]<=0||r[1]+r[2]>e.segmentCount)&&p(`invalid or duplicate thermal material`),t.add(r[0])}}function I(e,t,n,r,i){let{thermalClosureGraphSet:a,thermalPhaseResponseTable:o}=e,s=a.metadata.filter(e=>e.segmentIndex===t);s.length!==1&&p(`missing or ambiguous actual phase graph`);let c=s[0].graphIndex,l=a.graphs[c],u=[];for(let e=0;e<o.responseCount;e+=1){let t=o.responses.subarray(e*16,e*16+16);t[0]===n&&t[6]===r&&u.push(t)}let d=[n,i.caloricSegmentType,c,1,i.eStart,i.eEnd,r,r,i.restDensityKgPerM3,i.restDensityKgPerM3,1,1,0,1,0,0];(u.length!==1||!P(u[0],d)||l?.nodeCount!==1||l.sampleCount!==2||l.sampleRows?.length!==8||l.nodeRows?.[0]!==1||l.nodeRows[1]!==0||l.nodeRows[2]!==1||l.nodeRows[4]!==0||l.nodeRows[5]!==2||l.nodeRows[6]!==i.eStart||l.nodeRows[7]!==i.eEnd||l.nodeRows[10]!==1)&&p(`explicit phase needs the exact affine thermal graph`);let f=Math.fround((i.tHi-i.tLo)/(i.eEnd-i.eStart));P(l.sampleRows,[i.eStart,i.tLo,f,0,i.eEnd,i.tHi,f,0])||p(`phase graph differs from the declared packed model`)}function L({thermalMaterialTable:s,condensableThermodynamicsByMaterial:c}={}){let l=N(s);F(s),(!c||typeof c!=`object`||Array.isArray(c))&&p(`explicit models by material required`),N(c);let u=Object.entries(c);u.length||p(`at least one explicitly enrolled model required`);let d=a({thermalMaterialTable:s,requireExactContent:!0}),h=[],g=new Set;for(let[a,o]of u.sort(([e],[t])=>e.localeCompare(t))){r(o)||p(`original created explicit model required`);let c=i(a);g.has(c)&&p(`duplicate enrolled material identity`),g.add(c);let l=s.metadata.filter(e=>e.materialId===c),u=[];for(let e=0;e<s.materialCount;e+=1)s.records[e*8]===c&&u.push(e);(l.length!==1||u.length!==1||l[0].material!==a||l[0].phaseCaloric!==!0||l[0].caloricEnergyBasis!==o.energyBasis||l[0].caloricProvenance!==o.provenance||N(l[0].caloricInitializationProperties)!==N(t(o)))&&p(`thermal material lacks matching explicit model identity, M or Cp`);let f=s.records.subarray(u[0]*8,u[0]*8+8),_=f[1],v=e(o),y=o.solidCaloric,b=y?[2,Math.fround(y.referencePressurePa),Math.fround(y.referenceTemperatureK)]:[0,0,0];(f[2]!==v.length||f[3]!==1||f[5]!==b[0]||f[6]!==b[1]||f[7]!==b[2]||l[0].segmentOffset!==_||l[0].segmentCount!==v.length)&&p(`enrolled material must contain its complete declared pure-phase roster`);for(let e=0;e<v.length;e+=1){let t=v[e],r=n[t.phase],i=_+e,o=s.segments.subarray(i*12,i*12+12),l=s.segmentMetadata[i];(!P(o,[c,t.caloricSegmentType,r,r,t.eStart,t.eEnd,t.tLo,t.tHi,t.restDensityKgPerM3,t.restDensityKgPerM3,1])||!Number.isFinite(o[11])||o[11]<0||l?.material!==a||l.materialId!==c||l.segmentIndex!==i||l.phaseCaloric!==!0||Object.entries(t).some(([e,t])=>!Object.is(l[e],t))||l.debyeTemperatureK)&&p(`actual phase rows differ from the declared model`),I(d,i,c,r,t)}let x=v.find(e=>e.phase===`gas`),S=Math.fround(o.molarMassKgPerMol),C=Math.fround((x.eEnd-x.eStart)/(x.tHi-x.tLo));(!m(S)||!m(C))&&p(`unrepresentable material M or Cv`),h.push(c,S,C,x.eStart,x.eEnd,x.tLo,x.tHi,1)}N(s)!==l&&p(`thermal input changed during compilation`);let _=Object.freeze({schema:o,materialCount:u.length,exchangeIntervalAdmitted:!1,scientificValidation:!1});return f.set(_,{thermalMaterialTable:s,tableSnapshot:l,records:new Float32Array(h),models:u.sort(([e],[t])=>e.localeCompare(t))}),_}function R(e,t){let n=f.get(e);return(!n||n.thermalMaterialTable!==t||N(t)!==n.tableSnapshot)&&p(`unissued, copied or stale caloric authority`),n}function te(e,{thermalMaterialTable:t}={}){return R(e,t),!0}function z(e,{thermalMaterialTable:t}={}){let n=R(e,t);return Object.freeze({schema:e.schema,records:n.records.slice(),materialCount:e.materialCount,recordStrideFloats:8,exchangeIntervalAdmitted:!1,scientificValidation:!1})}function B(t,{thermalMaterialTable:n,surfaceModels:r}={}){let a=R(t,n);N(r),(!r||typeof r!=`object`||Array.isArray(r))&&p(`explicit surface models by material required`);let o=new Set(a.models.map(([e])=>e));Object.keys(r).some(e=>!o.has(e))&&p(`surface model material is not enrolled in the exact caloric authority`);let s=[],c=[];for(let[t,n]of a.models){let a=e(n),o=a.find(e=>e.phase===`liquid`),l=a.find(e=>e.phase===`gas`),u=Object.hasOwn(r,t)?r[t]:null,d=0,f=0,b=0;if(u!=null){o||p(`gas-only material cannot declare a liquid surface or mass-exchange law`);let e=[`schema`,`provenance`,`interceptNPerM`,`slopeNPerMK`,`minTemperatureK`,`maxTemperatureK`];(u.schema!==`peercompute.ulg.linear-pure-interface.v1`||typeof u.provenance!=`string`||!u.provenance.trim()||Reflect.ownKeys(u).some(t=>!e.includes(t))||!e.every(e=>Object.hasOwn(u,e))||!Number.isFinite(u.minTemperatureK)||!Number.isFinite(u.maxTemperatureK)||!(u.minTemperatureK>0)||u.minTemperatureK>o.tLo||u.maxTemperatureK<o.tHi)&&p(`complete covering linear pure-interface model required`),d=Math.fround(u.interceptNPerM),f=Math.fround(u.slopeNPerMK);let t=e=>Math.fround(d+Math.fround(f*e));(typeof u.interceptNPerM!=`number`||typeof u.slopeNPerMK!=`number`||!Number.isFinite(d)||!(d>0)||!Number.isFinite(f)||!m(t(o.tLo))||!m(t(o.tHi)))&&p(`finite positive surface internal energy and tension throughout the packed domain required`),b=1}let x=o?o.tHi:l.tHi,S=!!(o&&l.tHi>o.tHi),C=S?n.vaporReferenceInternalEnergyJPerKg+n.vaporCvJPerKgK*(n.maxTemperatureK-n.referenceTemperatureK):n.vaporEnergyMaxJPerKg,w=S?Math.fround(C):l.eEnd,M=Math.fround(w-l.eStart),N=Math.fround(x-l.tLo),P=Math.fround(N/M),F=Math.fround((w-l.eStart)/(x-l.tLo)),I=Math.fround(1+n.specificGasConstantJPerKgK/F);if(S){let e=Math.max(1e-4,n.maxTemperatureK*1e-6),t=Math.max(Math.fround(1e-4),T(x*Math.fround(1e-6))),r=Math.max(Math.abs(l.eStart-n.vaporEnergyMinJPerKg)/n.vaporCvJPerKgK+Math.abs(l.tLo-n.minTemperatureK),Math.abs(w-C)/n.vaporCvJPerKgK+Math.abs(x-n.maxTemperatureK)),i=Math.fround(l.eEnd-l.eStart),a=Math.fround(l.tHi-l.tLo),s=Math.fround(i/a),c=Math.fround(M/i),u=Math.fround(n.molarMassKgPerMol),S=Math.fround(n.maxPressurePa),L=o?Math.fround(o.eEnd-o.eStart):0,R=o?k(o.eEnd,o.eStart):0,te=o?A(o.eEnd,o.eStart):0,z=k(w,l.eStart),B=A(w,l.eStart),V=k(l.eEnd,l.eStart),H=A(l.eEnd,l.eStart),U=k(x,l.tLo),W=A(x,l.tLo),ne=k(l.tHi,l.tLo),G=A(l.tHi,l.tLo),K=(e,t)=>e>=h&&t<=g,re=e=>{let t=f*e,n=T(t),r=E(t);if(!Number.isFinite(n)||!Number.isFinite(r))return!1;let i=Math.abs(t)<h?Math.min(n,0):n,a=Math.abs(t)<h?Math.max(r,0):r,o=D(d,i),s=O(d,a),c=D(d,t),l=O(d,t);return o>=h&&s<=_&&c>=h&&l<=_},ie=b!==1||d>=h&&d<=_&&y(f)&&re(l.tLo)&&re(x),ae=z/W,oe=B/U,se=T(ae*.999999999999999)-2.5*j(ae),ce=E(oe*1.000000000000001)+2.5*j(oe),q=v/u,le=T(T(q*.999999999999999)-2.5*j(q)),J=E(E(q*1.000000000000001)+2.5*j(q)),ue=le/F,de=J/F,fe=T(ue*.999999999999999)-2.5*j(ue),pe=E(de*1.000000000000001)+2.5*j(de),me=D(1,fe),he=O(1,pe),Y=(e,t)=>{if(!Number.isFinite(e)||Math.abs(e)>_)return!1;let n=T(Math.fround(1e-5)*Math.abs(t));return ee(e,t)<=(n<h?0:n)},ge=Math.fround(l.tLo+c*a),_e=Math.fround(l.tLo+Math.fround(c*a)),ve=((l.eStart>=0&&w<=2*l.eStart||w<=0&&l.eStart>=2*w?0:j(B))+h)*(W/z+G/V),ye=B*Math.max(Math.abs(W/z-ne/H),Math.abs(G/V-U/B))+1e-14*B*(W/z+G/V),X=B/z,be=B/V,xe=2.5*j(X)+h,Se=2.5*j(be)+h,Ce=E(X*1.000000000000001+xe),we=E(be*1.000000000000001+Se),Z=Ce*W,Q=we*G,Te=E(Z),Ee=E(Q),De=Math.max(O(l.tLo,Te),O(l.tLo,Z)),Oe=Math.max(O(l.tLo,Ee),O(l.tLo,Q)),$=Math.max(x,De,Oe),ke=j(Z)+h,Ae=j(Q)+h,je=xe*W+Se*G+ke+Ae+2*(j($)+h),Me=(ye+ve+je)*1.000000000001;(!m(M)||!m(N)||!m(P)||!m(s)||!K(z,B)||!K(V,H)||!K(U,W)||!K(ne,G)||!K(F,F)||!K(s,s)||!K(u,u)||!y(l.eStart)||!y(w)||!y(l.eEnd)||o&&(!K(R,te)||!(L>=h)||!y(o.eStart)||!y(o.eEnd)||!(o.restDensityKgPerM3>=h))||!(l.tLo>=h&&x>=h&&l.tHi>=h)||!(S>=h&&S<=_)||!ie||!(P>=h)||!(c>=h)||!(le>=h&&Number.isFinite(J)&&J<=_*.5)||!(se>=h&&Y(se,F)&&Y(ce,F))||!(me>1&&Y(me,I)&&Y(he,I))||!(Number.isFinite($)&&$<=_)||Math.fround(l.tLo+N)>x||r>e||!Number.isFinite(ge)||!Number.isFinite(_e)||Math.abs(ge-x)>t||Math.abs(_e-x)>t||!Number.isFinite(Me)||E(Me)>t||Math.abs(F-s)>1e-5*Math.max(Math.abs(F),Math.abs(s)))&&p(`unrepresentable exchange material coefficients`)}let L=[i(t),Math.fround(n.molarMassKgPerMol),l.eStart,w,o?.eStart??0,o?.eEnd??0,l.tLo,x,o?.restDensityKgPerM3??0,d,f,b,F,I,Math.fround(n.maxPressurePa),+!o];(!L.every(Number.isFinite)||!m(w-l.eStart)||!m(F)||Math.abs(F/n.vaporCvJPerKgK-1)>1e-4||!(I>1)||!(L[14]>0))&&p(`unrepresentable exchange material coefficients`),s.push(...L),c.push(t)}return R(t,n),Object.freeze({records:new Float32Array(s),materialCount:c.length,recordStrideFloats:16,materials:Object.freeze(c),surfaceModel:`linear-pure-interface`,kineticAuthorization:!1,exchangeIntervalAdmitted:!1,scientificValidation:!1})}function V(e,{thermalMaterialTable:t,surfaceModels:n,rateModels:r}={}){let i=R(e,t),a=B(e,{thermalMaterialTable:t,surfaceModels:n});N(r),(!r||Array.isArray(r)||typeof r!=`object`||!Object.keys(r).length)&&p(`explicit rate models by liquid material required`);let o=a.materials,s=o.length;Object.keys(r).some(e=>!o.includes(e))&&p(`rate material is not enrolled`);let c=new Float32Array(s*16+s*s),l=(e,t,n=!1)=>{let r=Math.fround(e);return(typeof e!=`number`||!Number.isFinite(r)||e<0||n&&e===0||e!==0&&r<2**-126)&&p(`representable ${t} required`),r};for(let[e,[t,n]]of i.models.entries()){if(!Object.hasOwn(r,t))continue;let i=r[t],u=[`schema`,`provenance`,`massMobilityPerAreaKg2KPerJsM2`,`maxAbsAffinityJPerKgK`,`maxTemperatureDifferenceK`,`heatTransferCoefficientsWPerM2K`];(!i||typeof i!=`object`||i.schema!==`peercompute.ulg.near-equilibrium-onsager.v1`||typeof i.provenance!=`string`||!i.provenance.trim()||Reflect.ownKeys(i).some(e=>!u.includes(e))||!u.every(e=>Object.hasOwn(i,e))||a.records[e*16+11]!==1)&&p(`complete bounded liquid rate model required`);let d=i.heatTransferCoefficientsWPerM2K;(!d||typeof d!=`object`||Array.isArray(d)||Reflect.ownKeys(d).length!==s||!o.every(e=>Object.hasOwn(d,e)))&&p(`explicit heat coefficients for every enrolled gas material required`),c.set([1,n.referenceTemperatureK,n.referencePressurePa,n.vaporizationReferenceEnthalpyJPerKg,n.liquidCpJPerKgK,n.vaporCpJPerKgK,n.specificGasConstantJPerKgK,n.vaporCvJPerKgK,n.vaporReferenceInternalEnergyJPerKg,l(i.massMobilityPerAreaKg2KPerJsM2,`mass mobility`),l(i.maxAbsAffinityJPerKgK,`affinity domain`,!0),l(i.maxTemperatureDifferenceK,`temperature-jump domain`,!0),0,0,0,0],e*16);for(let t=0;t<s;t++)c[s*16+e*s+t]=l(d[o[t]],`heat coefficient`)}return c.every(Number.isFinite)||p(`unrepresentable rate thermodynamics`),R(e,t),Object.freeze({records:c,model:`near-equilibrium-onsager`,integration:`frozen-initial-rate`,scientificValidation:!1})}const H=`
@group(0) @binding(12) var<storage, read> gas_caloric_materials: array<f32>;
@group(0) @binding(13) var<storage, read_write> gas_caloric_cells: array<f32>;
struct GasCaloricState {
  heat_capacity: f32,
  centered_energy: f32,
  anchor_temperature: f32,
  min_temperature: f32,
  max_temperature: f32,
  member_count: u32,
  errors: u32,
};
fn gas_caloric_empty() -> GasCaloricState {
  return GasCaloricState(0.0, 0.0, 0.0, 0.0, 0.0, 0u, 0u);
}
fn gas_caloric_add(acc: GasCaloricState, row: u32) -> GasCaloricState {
  var next = acc;
  if (params.compact_stride != 16u || row > arrayLength(&compact_rows)
    || arrayLength(&compact_rows) - row < 16u || acc.member_count >= 16777215u) {
    next.errors = next.errors | 2u; return next;
  }
  let id = compact_rows[row + 3u];
  let mass = compact_rows[row + 4u];
  let moles = compact_rows[row + 5u];
  let u = compact_rows[row + 12u];
  let raw_temperature = compact_rows[row + 13u];
  if (!finite_f32(id) || id < 1.0 || id > 16777215.0 || floor(id) != id
    || !finite_f32(mass) || !(mass > 0.0) || !finite_f32(moles) || !(moles > 0.0)
    || !finite_f32(u) || !finite_f32(raw_temperature) || !(raw_temperature > 0.0)
    || compact_rows[row + 10u] != 1.0 || compact_rows[row + 11u] != 1.0
    || compact_rows[row + 14u] != 3.0 || compact_rows[row + 15u] != 0.0) {
    next.errors = next.errors | 2u; return next;
  }
  var material = 0u;
  var matches = 0u;
  for (var offset = 0u; offset + 7u < arrayLength(&gas_caloric_materials); offset = offset + 8u) {
    if (gas_caloric_materials[offset] == id) { material = offset; matches = matches + 1u; }
  }
  if (matches != 1u || arrayLength(&gas_caloric_materials) % 8u != 0u) {
    next.errors = next.errors | 4u; return next;
  }
  for (var lane = 0u; lane < 8u; lane = lane + 1u) {
    if (!finite_f32(gas_caloric_materials[material + lane])) {
      next.errors = next.errors | 64u; return next;
    }
  }
  let molar_mass = gas_caloric_materials[material + 1u];
  let cv = gas_caloric_materials[material + 2u];
  let u_lo = gas_caloric_materials[material + 3u];
  let u_hi = gas_caloric_materials[material + 4u];
  let t_lo = gas_caloric_materials[material + 5u];
  let t_hi = gas_caloric_materials[material + 6u];
  let span_u = u_hi - u_lo;
  let span_t = t_hi - t_lo;
  if (!(molar_mass > 0.0) || !(cv > 0.0) || !(t_lo > 0.0) || !(span_t > 0.0)
    || !finite_f32(span_u) || !(span_u > 0.0) || !finite_f32(span_t)
    || gas_caloric_materials[material + 7u] != 1.0) {
    next.errors = next.errors | 64u; return next;
  }
  let expected_mass = moles * molar_mass;
  if (!finite_f32(expected_mass) || !(expected_mass > 0.0)
    || abs(mass - expected_mass) > 1.0e-5 * max(mass, expected_mass)) {
    next.errors = next.errors | 8u; return next;
  }
  if (u < u_lo || u > u_hi || raw_temperature < t_lo || raw_temperature > t_hi) {
    next.errors = next.errors | 32u; return next;
  }
  let above_lo = u - u_lo;
  let resolved_temperature = t_lo + (above_lo / span_u) * span_t;
  let temperature_budget = max(1.0e-4, t_hi * 1.0e-6);
  if (!finite_f32(above_lo) || !finite_f32(resolved_temperature)
    || abs(raw_temperature - resolved_temperature) > temperature_budget) {
    next.errors = next.errors | 16u; return next;
  }
  // Center each member's ACTUAL U on the first member's resolved temperature.
  // Subtract its own Ulo first, so independent material energy-zero shifts
  // never pollute the sum with absolute formation/reference energies.
  let anchor = select(acc.anchor_temperature, resolved_temperature, acc.member_count == 0u);
  let anchor_above_lo = (anchor - t_lo) * cv;
  let centered_u = above_lo - anchor_above_lo;
  let capacity = mass * cv;
  let centered_energy = mass * centered_u;
  next.heat_capacity = acc.heat_capacity + capacity;
  next.centered_energy = acc.centered_energy + centered_energy;
  next.anchor_temperature = anchor;
  next.min_temperature = select(max(acc.min_temperature, t_lo), t_lo, acc.member_count == 0u);
  next.max_temperature = select(min(acc.max_temperature, t_hi), t_hi, acc.member_count == 0u);
  next.member_count = acc.member_count + 1u;
  if (!finite_f32(anchor_above_lo) || !finite_f32(centered_u)
    || !finite_f32(capacity) || !(capacity > 0.0) || !finite_f32(centered_energy)
    || !finite_f32(next.heat_capacity) || !finite_f32(next.centered_energy)) {
    next.errors = next.errors | 64u;
  }
  if (next.min_temperature > next.max_temperature) { next.errors = next.errors | 32u; }
  return next;
}
fn gas_caloric_write(cell_index: u32, acc: GasCaloricState) {
  let row = cell_index * 8u;
  for (var lane = 0u; lane < 8u; lane = lane + 1u) { gas_caloric_cells[row + lane] = 0.0; }
  var errors = acc.errors;
  if (acc.member_count == 0u || !(acc.heat_capacity > 0.0)) { errors = errors | 2u; }
  var temperature = 0.0;
  if (errors == 0u) {
    temperature = acc.anchor_temperature + acc.centered_energy / acc.heat_capacity;
    if (!finite_f32(temperature)) { errors = errors | 64u; }
    if (temperature < acc.min_temperature || temperature > acc.max_temperature) { errors = errors | 32u; }
  }
  if (errors != 0u) { gas_caloric_cells[row + 7u] = f32(errors); return; }
  gas_caloric_cells[row] = acc.heat_capacity;
  gas_caloric_cells[row + 1u] = acc.centered_energy;
  gas_caloric_cells[row + 2u] = acc.anchor_temperature;
  gas_caloric_cells[row + 3u] = temperature;
  gas_caloric_cells[row + 4u] = acc.min_temperature;
  gas_caloric_cells[row + 5u] = acc.max_temperature;
  gas_caloric_cells[row + 6u] = f32(acc.member_count);
  gas_caloric_cells[row + 7u] = 1.0;
}
`;function U(e){if(!(e instanceof Float32Array)||e.length%8!=0)throw TypeError(`Caloric admission needs complete eight-float rows`);let t=[];for(let n=0;n<e.length;n+=8){let r=e.subarray(n,n+8),i=r[7]===1;if(!Number.isInteger(r[7])||r[7]<0||r[7]>127||r[7]!==1&&r[7]&1||i&&(!r.every(Number.isFinite)||!(r[0]>0)||!(r[2]>0)||!(r[4]>0)||r[4]>r[5]||r[3]<r[4]||r[3]>r[5]||!Number.isInteger(r[6])||r[6]<1||r[6]>16777215))throw TypeError(`Malformed caloric admission result`);t.push(Object.freeze({cellIndex:n/8,ready:i,statusFlags:r[7],heatCapacityJPerK:i?r[0]:null,centeredEnergyJ:i?r[1]:null,anchorTemperatureK:i?r[2]:null,equilibriumTemperatureK:i?r[3]:null,minDomainTemperatureK:i?r[4]:null,maxDomainTemperatureK:i?r[5]:null,memberCount:i?r[6]:null,caloricClosureAdmitted:i,exchangeIntervalAdmitted:!1,scientificValidation:!1}))}return Object.freeze(t)}export{o as SPH_SPATIAL_GAS_CALORIC_AUTHORITY_SCHEMA,c as SPH_SPATIAL_GAS_CALORIC_CELL_ROW_FLOATS,l as SPH_SPATIAL_GAS_CALORIC_MATERIAL_LAYOUT,s as SPH_SPATIAL_GAS_CALORIC_MATERIAL_ROW_FLOATS,d as SPH_SPATIAL_GAS_CALORIC_MOLAR_MASS_RELATIVE_BUDGET,u as SPH_SPATIAL_GAS_CALORIC_STATUS,L as createSphSpatialGasCaloricAuthority,U as decodeSphSpatialGasCaloricAdmissionRows,z as resolveSphSpatialGasCaloricAuthority,B as resolveSphSpatialGasExchangeMaterials,V as resolveSphSpatialGasExchangeRates,H as sphSpatialGasCaloricAdmissionWgsl,te as validateSphSpatialGasCaloricAuthority};
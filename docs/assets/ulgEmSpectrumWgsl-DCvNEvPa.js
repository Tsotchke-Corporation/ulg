import{Fg as e,Pg as t,Rg as n}from"./src-CRkCE8TS.js";import{d as r,h as i,i as a,n as o,r as s,u as c}from"./lawAdapterContract-BD2LSImo.js";import{G as l,ct as u,ft as d,lt as f}from"./materialDynamicsBank-DLKCAJ9c.js";import{t as p}from"./lawDagEpochScheduler-OXY1ff88.js";import{t as m}from"./gpuHandles-9YCRwjwG.js";import{i as h}from"./schroederSpatialDirectoryGpu-Bof171g3.js";import{A as g,E as _,F as v,I as y,L as b,M as x,N as S,O as C,P as w,R as T,T as E,_ as D,g as O,k,n as A,x as j,y as M,z as N}from"./workshopMaterialPhysics-B73Xv3E8.js";import{n as ee,t as te}from"./schroederSpatialScaleAtlasRuntime-D3ucYtnd.js";import{n as ne}from"./canonicalMpmEngine-C--aWKkG.js";var P=`ulg.unified.eshkol-chebyshev-closures.v1`,re=8,ie=re*Uint32Array.BYTES_PER_ELEMENT,F=Object.freeze({IAPWS_T_DEW:0,IAPWS_LN_FLAT:1,IAPWS_T_SAT:2,IAPWS_T_DOME_2D:3,BOSCH_HALE_DT:4,BOSCH_HALE_DDN:5,BOSCH_HALE_DDP:6,BOSCH_HALE_DHE3:7,BOSCH_HALE_TT:8,BOSCH_HALE_HE3HE3:9,NEVINS_SWAIN_PB11:10}),ae=.0048517,oe=322,I=273.16,L=611.657,se=.005,R=1e-4,ce=Math.log(ae),le=Math.log(oe),ue=-1e-4,de=Math.sqrt(1-I/D)+R,fe=Math.log(L),z=Math.log(O),B=Math.log(se),V=Math.log(1.005),H=.2,U=100,W=.5,G=190,pe=.5,me=250,K=5,q=400,J=5,he=400,Y=Math.log(H)-R,ge=Math.log(U)+R,X=Math.log(W)-R,_e=Math.log(G)+R,ve=Math.log(pe)-R,ye=Math.log(me)+R,be=Math.log(K)-R,xe=Math.log(q)+R,Se=Math.log(J)-R,Ce=Math.log(he)+R;function we(e){let t=Math.max(260,Math.min(D,Number(e))),n=Math.max(0,1-t/D),r=Math.sqrt(n),i=n*n,a=i*n,o=i*i,s=a*a,c=-7.85951783*n+1.84408259*n*r-11.7866497*a+22.6807411*a*r-15.9618719*o+1.80122502*s*n*r,l=-7.85951783+2.766123885*r-35.3599491*i+79.38259385*i*r-63.8474876*a+13.50918765*s*r,u=D/t*c,d=O*Math.exp(u);return[d,-(d/t)*(u+l)]}function Te(e){if(e>=oe)return D;if(e<=ae)return I;let t=I,n=D;for(let r=0;r<60;r+=1){let r=.5*(t+n);_(r)<e?t=r:n=r}return .5*(t+n)}function Ee(e,t){let[n,r]=we(t),i=Math.max(1/E(t),1/Math.max(e,ae));return 4186*(t-273.15)+Math.max(0,t*r-n)*Math.max(0,i-.001)}function De(e){let t=Math.max(.05,Number(e)),n=34.3827,r=t*(.0151361+t*(.00460643-t*10675e-8)),i=1+t*(.0751886+t*(.0135+t*1366e-8)),a=t/Math.max(1e-4,1-r/i),o=Math.cbrt(n*n/(4*a));return Math.max(1e-45,1.17302e-9*a*Math.sqrt(o/(1124656*t*t*t))*Math.exp(-3*o)*1e-6)}function Oe(e){let t=Math.max(.05,Number(e)),n=31.397,r=t/Math.max(1e-4,1-t*.00585778/(1+t*(.00768222-t*2964e-9))),i=Math.cbrt(n*n/(4*r));return Math.max(1e-45,54336e-16*r*Math.sqrt(i/(937814*t*t*t))*Math.exp(-3*i)*1e-6)}function ke(e){let t=Math.max(.05,Number(e)),n=31.397,r=t/Math.max(1e-4,1-t*.00341267/(1+t*(.00199167+t*10506e-9))),i=Math.cbrt(n*n/(4*r));return Math.max(1e-45,565718e-17*r*Math.sqrt(i/(937814*t*t*t))*Math.exp(-3*i)*1e-6)}function Ae(e){let t=Math.max(.1,Number(e)),n=68.7508,r=t*(.00641918-t*19108e-9),i=1+t*(-.00202896+t*135776e-9),a=t/Math.max(1e-4,1-r/Math.max(.1,i)),o=Math.cbrt(n*n/(4*a));return Math.max(1e-45,551036e-15*a*Math.sqrt(o/(1124572*t*t*t))*Math.exp(-3*o)*1e-6)}function je(e){let t=Math.max(.1,Number(e)),n=38.45,r=t/Math.max(1e-4,1-t*.0022/(1+t*.014)),i=Math.cbrt(n*n/(4*r));return Math.max(1e-45,52e-12*r*Math.sqrt(i/(1404590*t*t*t))*Math.exp(-3*i)*1e-6)}function Z(e){let t=Math.max(1,Number(e)),n=153.8,r=Math.cbrt(n*n/(4*t));return Math.max(1e-45,2.8e-9*t*Math.sqrt(r/(1404590*t*t*t))*Math.exp(-3*r)*1e-6)}function Me(e){let t=Math.max(1,Number(e)),n=150.3,r=Math.cbrt(n*n/(4*t)),i=16e-9*t*Math.sqrt(r/(859526*t*t*t))*Math.exp(-3*r),a=t**-1.5,o=541e-17*a*Math.exp(-148/t),s=1e-13*a*Math.exp(-620/t);return Math.max(1e-45,(i+o+s)*1e-6)}var Ne=null;function Pe(){if(Ne)return Ne;let e=d({id:`ulg.unified.iapws-h2o-t-dew-vs-ln-rho`,inputs:[{name:`lnRho`,unit:`ln(kg/m^3)`}],output:{name:`tDewK`,unit:`K`},stateContract:{reads:[`fluid-rho-h2o`],writes:[`eos-t-dew`]},conservationInvariants:[`monotonicity-dt-drho-positive`,`critical-endpoint-exact`],envelope:{ranges:{lnRho:[ce,le]},temperatureRangeK:[I,D],densityRangeKgM3:[ae,oe],phase:`two-phase-saturation`},fallbackPolicy:u.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron`,eshkolBody:`(define (iapws-t-dew ln-rho) (invert-rho-vap (exp ln-rho)))`,evaluate:({lnRho:e})=>Te(Math.exp(e))}),t=d({id:`ulg.unified.iapws-h2o-ln-flat-vs-sqrt-tau`,inputs:[{name:`sTau`,unit:`1`}],output:{name:`lnFlat`,unit:`ln(Pa)`},stateContract:{reads:[`eos-temperature-k`],writes:[`eos-latent-pressure-slope`]},conservationInvariants:[`clausius-clapeyron-positivity`],envelope:{ranges:{sTau:[ue,de]},temperatureRangeK:[I,D],phase:`two-phase-saturation`},fallbackPolicy:u.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron`,eshkolBody:`(define (iapws-ln-flat s-tau) (let ((T (* T_crit (- 1.0 (* s-tau s-tau))))) (log (- (* T (dp-sat-dt T)) (p-sat T)))))`,evaluate:({sTau:e})=>{let t=D*(1-e*e),[n,r]=we(t);return Math.log(Math.max(.001,t*r-n))}}),n=d({id:`ulg.unified.iapws-h2o-tsat-vs-ln-p`,inputs:[{name:`lnP`,unit:`ln(Pa)`}],output:{name:`tSatK`,unit:`K`},stateContract:{reads:[`fluid-pressure-pa`],writes:[`eos-t-sat`]},conservationInvariants:[`monotonicity-dt-dp-positive`],envelope:{ranges:{lnP:[fe,z]},temperatureRangeK:[I,D],pressureRangePa:[L,O],phase:`two-phase-saturation`},fallbackPolicy:u.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron`,eshkolBody:`(define (iapws-t-sat ln-p) (invert-p-sat (exp ln-p)))`,evaluate:({lnP:e})=>C(Math.exp(e))}),a=d({id:`ulg.unified.iapws-h2o-2phase-tdome-2d`,inputs:[{name:`lnRho`,unit:`ln(kg/m^3)`},{name:`wEnergy`,unit:`1`}],output:{name:`tDomeK`,unit:`K`},stateContract:{reads:[`fluid-rho-h2o`,`fluid-internal-energy`],writes:[`eos-two-phase-temperature-seed`]},conservationInvariants:[`first-law-internal-energy-monotonicity`],envelope:{ranges:{lnRho:[ce,le],wEnergy:[B,V]},temperatureRangeK:[I,D],densityRangeKgM3:[ae,oe],phase:`two-phase-dome`},fallbackPolicy:u.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron-2d-inverse`,eshkolBody:`(define (iapws-t-dome-2d ln-rho w-e) (invert-two-phase-e (exp ln-rho) (- (exp w-e) 0.005)))`,evaluate:({lnRho:e,wEnergy:t})=>{let n=Math.exp(e),r=Math.max(0,Math.min(1,Math.exp(t)-se)),i=Te(n);if(i<=273.1601)return I;let a=Ee(n,I),o=a+r*(Ee(n,i)-a),s=I,c=i;for(let e=0;e<55;e+=1){let e=.5*(s+c);Ee(n,e)<o?s=e:c=e}return .5*(s+c)}}),o=(e,t,n,r,i,a,o)=>d({id:e,inputs:[{name:`lnTkeV`,unit:`ln(keV)`}],output:{name:`lnSigmaV`,unit:`ln(m^3/s)`},stateContract:{reads:[`plasma-ti-kev`],writes:[`fusion-reactivity-m3s`]},conservationInvariants:[`positive-reactivity`,`gamow-peak-smoothness`],envelope:{ranges:{lnTkeV:[r,i]},temperatureRangeK:[t*11604500,n*11604500],phase:`fusion-plasma`},fallbackPolicy:u.ASYNC,sourceMethod:`bosch-hale-1992-table-iv`,eshkolBody:o,evaluate:({lnTkeV:e})=>Math.log(a(Math.exp(e)))}),s=o(`ulg.unified.bosch-hale-ln-sv-dt`,H,U,Y,ge,De,`(define (bosch-hale-ln-sv-dt ln-t) (log (bosch-hale-dt (exp ln-t))))`),l=o(`ulg.unified.bosch-hale-ln-sv-ddn`,H,U,Y,ge,Oe,`(define (bosch-hale-ln-sv-ddn ln-t) (log (bosch-hale-ddn (exp ln-t))))`),p=o(`ulg.unified.bosch-hale-ln-sv-ddp`,H,U,Y,ge,ke,`(define (bosch-hale-ln-sv-ddp ln-t) (log (bosch-hale-ddp (exp ln-t))))`),m=o(`ulg.unified.bosch-hale-ln-sv-dhe3`,W,G,X,_e,Ae,`(define (bosch-hale-ln-sv-dhe3 ln-t) (log (bosch-hale-dhe3 (exp ln-t))))`),h=o(`ulg.unified.bosch-hale-ln-sv-tt`,pe,me,ve,ye,je,`(define (bosch-hale-ln-sv-tt ln-t) (log (bosch-hale-tt (exp ln-t))))`),g=o(`ulg.unified.bosch-hale-ln-sv-he3he3`,K,q,be,xe,Z,`(define (bosch-hale-ln-sv-he3he3 ln-t) (log (bosch-hale-he3he3 (exp ln-t))))`),_=o(`ulg.unified.nevins-swain-ln-sv-pb11`,J,he,Se,Ce,Me,`(define (nevins-swain-ln-sv-pb11 ln-t) (log (nevins-swain-pb11 (exp ln-t))))`),v=[f(e,{degrees:[14],relativeTolerance:1e-4,composition:{H2O:1}}),f(t,{degrees:[10],relativeTolerance:2e-4,composition:{H2O:1}}),f(n,{degrees:[14],relativeTolerance:2e-4,composition:{H2O:1}}),f(a,{degrees:[5,5],relativeTolerance:.03,composition:{H2O:1}}),f(s,{degrees:[14],relativeTolerance:1e-4,composition:{D:.5,T:.5}}),f(l,{degrees:[12],relativeTolerance:1e-4,composition:{D:1}}),f(p,{degrees:[12],relativeTolerance:1e-4,composition:{D:1}}),f(m,{degrees:[14],relativeTolerance:1e-4,composition:{D:.5,He3:.5}}),f(h,{degrees:[16],relativeTolerance:1e-4,composition:{T:1}}),f(g,{degrees:[16],relativeTolerance:1e-4,composition:{He3:1}}),f(_,{degrees:[16],relativeTolerance:1e-4,composition:{H:.5,B11:.5}})],y=r(v.map(e=>e.responseFunction)),b=i(v.map(e=>`${e.lawId}:${e.sourceHash}:${e.invalidationKey}`).join(`|`),`unified-eshkol-closures`);return Ne=Object.freeze({schema:P,gpuTableSchema:c,generation:1,slots:F,laws:Object.freeze(v),packed:y,sourceFingerprint:b,domains:Object.freeze({iapwsRhoH2oKgM3:Object.freeze([ae,oe]),iapwsTempK:Object.freeze([I,D]),iapwsPressurePa:Object.freeze([L,O]),boschHaleDtKeV:Object.freeze([H,U]),boschHaleDhe3KeV:Object.freeze([W,G]),boschHaleTtKeV:Object.freeze([pe,me]),boschHaleHe3He3KeV:Object.freeze([K,q]),nevinsSwainPB11KeV:Object.freeze([J,he])}),errorBudgets:Object.freeze(v.map(e=>Object.freeze({lawId:e.lawId,surrogateRelativeBound:e.errorBudget.surrogateRelativeBound,gpuF32RoundingBound:e.errorBudget.gpuF32RoundingBound,invalidationKey:e.invalidationKey}))),scientificValidation:!1,fullPhysicsValidation:!1}),Ne}function Fe(e,{enabled:t=!0,schema:n=P}={}){let r=e||[];return Object.freeze({schema:n,enabled:!!t,hits:Number(r[0]??0),domainExitLow:Number(r[1]??0),domainExitHigh:Number(r[2]??0),analyticBypass:Number(r[3]??0),nonFiniteInput:Number(r[4]??0),fallbackDebtCount:Number(r[5]??0),maxNormalizedOvershoot:Number(r[6]??0)/1e6,generation:Number(r[7]??0)})}function Q({tableName:e=`eshkol_rf_table`,receiptName:t=`eshkol_receipt`}={}){let[n,r]=we(I),i=Math.max(0,I*r-n);return`
fn rf_finite(x: f32) -> bool { return abs(x) <= 3.4028234e38; }
fn rf_index(x: f32) -> bool { return x >= 0.0 && x < 16777216.0 && floor(x) == x; }

const ESHKOL_CLOSURE_GEN: u32 = 1u;
const ESHKOL_SLOT_IAPWS_T_DEW: u32 = ${F.IAPWS_T_DEW}u;
const ESHKOL_SLOT_IAPWS_LN_FLAT: u32 = ${F.IAPWS_LN_FLAT}u;
const ESHKOL_SLOT_IAPWS_T_SAT: u32 = ${F.IAPWS_T_SAT}u;
const ESHKOL_SLOT_IAPWS_T_DOME_2D: u32 = ${F.IAPWS_T_DOME_2D}u;
const ESHKOL_SLOT_BOSCH_DT: u32 = ${F.BOSCH_HALE_DT}u;
const ESHKOL_SLOT_BOSCH_DDN: u32 = ${F.BOSCH_HALE_DDN}u;
const ESHKOL_SLOT_BOSCH_DDP: u32 = ${F.BOSCH_HALE_DDP}u;
const ESHKOL_SLOT_BOSCH_DHE3: u32 = ${F.BOSCH_HALE_DHE3}u;
const ESHKOL_SLOT_BOSCH_TT: u32 = ${F.BOSCH_HALE_TT}u;
const ESHKOL_SLOT_BOSCH_HE3HE3: u32 = ${F.BOSCH_HALE_HE3HE3}u;
const ESHKOL_SLOT_NEVINS_PB11: u32 = ${F.NEVINS_SWAIN_PB11}u;
const ESHKOL_SRAM_CAP: u32 = 512u;
const ESHKOL_FLAT_TRIPLE_PA: f32 = ${i.toFixed(4)};

struct EshkolLocalReceipt {
  hits: u32,
  exit_lo: u32,
  exit_hi: u32,
  bypass: u32,
  non_finite: u32,
  fallback_debt: u32,
  max_over_micro: u32,
};

var<workgroup> sh_eshkol_rec: array<atomic<u32>, 7>;
// On-chip 2 KB workgroup SRAM cache holding all 11 Eshkol Chebyshev laws
// (loaded cooperatively by all 64 threads before the single barrier!).
var<workgroup> sh_eshkol_tbl: array<f32, 512>;
// Pre-validated per-slot descriptors computed ONCE per workgroup by threads 0..11:
//   sh_eshkol_slot_u[s] = vec4<u32>(valid_axes, base, n0, n1)  (0u => fail-closed!)
//   sh_eshkol_slot_f[s * 2u + 0u] = vec4<f32>(lo0, hi0, two_inv_w0, 0.0)
//   sh_eshkol_slot_f[s * 2u + 1u] = vec4<f32>(lo1, hi1, two_inv_w1, 0.0)
var<workgroup> sh_eshkol_slot_u: array<vec4<u32>, 12>;
var<workgroup> sh_eshkol_slot_f: array<vec4<f32>, 24>;

fn eshkol_wg_receipt_init(lidx: u32) {
  if (lidx < 7u) {
    atomicStore(&sh_eshkol_rec[lidx], 0u);
  }
  let tbl_len = arrayLength(&${e});
  let copy_n = min(tbl_len, ESHKOL_SRAM_CAP);
  for (var k = lidx; k < copy_n; k = k + 64u) {
    sh_eshkol_tbl[k] = ${e}[k];
  }
  if (lidx < 12u) {
    var su = vec4<u32>(0u);
    var sf0 = vec4<f32>(0.0);
    var sf1 = vec4<f32>(0.0);
    if (tbl_len >= 4u && tbl_len <= ESHKOL_SRAM_CAP) {
      let cf = ${e}[0u];
      let bf = ${e}[1u];
      if (rf_index(cf) && rf_index(bf)) {
        let fn_cnt = u32(cf);
        let c_base = u32(bf);
        if (fn_cnt > 0u && lidx < fn_cnt && c_base >= 4u + fn_cnt * 16u && c_base <= tbl_len) {
          let r = 4u + lidx * 16u;
          let axes_f = ${e}[r + 0u];
          let off_f = ${e}[r + 1u];
          let n0_f = ${e}[r + 2u];
          let n1_f = ${e}[r + 3u];
          let n2_f = ${e}[r + 4u];
          let lo0 = ${e}[r + 5u];
          let hi0 = ${e}[r + 6u];
          let lo1 = ${e}[r + 7u];
          let hi1 = ${e}[r + 8u];
          let bound = ${e}[r + 11u];
          let w0 = hi0 - lo0;
          let s0 = select(0.0, 2.0 / w0, w0 > 0.0);
          if ((axes_f == 1.0 || axes_f == 2.0)
            && rf_index(off_f) && rf_index(n0_f) && rf_index(n1_f) && n2_f == 1.0
            && n0_f >= 1.0 && n0_f <= 32.0 && n1_f >= 1.0 && n1_f <= 32.0
            && (axes_f == 2.0 || n1_f == 1.0)
            && rf_finite(lo0) && rf_finite(hi0) && rf_finite(w0) && w0 > 0.0 && rf_finite(s0) && s0 > 0.0
            && rf_finite(bound) && bound >= 0.0) {
            let off = u32(off_f);
            let n0 = u32(n0_f);
            let n1 = u32(n1_f);
            if (off <= tbl_len - c_base && n0 * n1 <= tbl_len - (c_base + off)) {
              if (axes_f == 1.0) {
                su = vec4<u32>(1u, c_base + off, n0, 1u);
                sf0 = vec4<f32>(lo0, hi0, s0, 0.0);
              } else {
                let w1 = hi1 - lo1;
                let s1 = select(0.0, 2.0 / w1, w1 > 0.0);
                if (rf_finite(lo1) && rf_finite(hi1) && rf_finite(w1) && w1 > 0.0 && rf_finite(s1) && s1 > 0.0) {
                  su = vec4<u32>(2u, c_base + off, n0, n1);
                  sf0 = vec4<f32>(lo0, hi0, s0, 0.0);
                  sf1 = vec4<f32>(lo1, hi1, s1, 0.0);
                }
              }
            }
          }
        }
      }
    }
    sh_eshkol_slot_u[lidx] = su;
    sh_eshkol_slot_f[lidx * 2u + 0u] = sf0;
    sh_eshkol_slot_f[lidx * 2u + 1u] = sf1;
  }
}

fn eshkol_sram_clenshaw_1d(base: u32, n: u32, t: f32) -> f32 {
  var b1 = 0.0;
  var b2 = 0.0;
  let two_t = 2.0 * t;
  for (var step = 0u; step + 1u < n; step = step + 1u) {
    let k = n - 1u - step;
    let b0 = two_t * b1 - b2 + sh_eshkol_tbl[base + k];
    b2 = b1;
    b1 = b0;
  }
  return t * b1 - b2 + sh_eshkol_tbl[base];
}

// 1-cycle SRAM zero-stack 1-D Clenshaw evaluator (strictly fail-closed via pre-validated slot cache).
fn eshkol_sram_eval_1d(slot: u32, x: f32) -> vec2<f32> {
  if (slot >= 12u || !rf_finite(x)) { return vec2<f32>(0.0); }
  let su = sh_eshkol_slot_u[slot];
  if (su.x != 1u) { return vec2<f32>(0.0); }
  let sf = sh_eshkol_slot_f[slot * 2u];
  if (!(x >= sf.x && x <= sf.y)) { return vec2<f32>(0.0); }
  let t = clamp((x - sf.x) * sf.z - 1.0, -1.0, 1.0);
  let val = eshkol_sram_clenshaw_1d(su.y, su.z, t);
  if (!rf_finite(val)) { return vec2<f32>(0.0); }
  return vec2<f32>(val, 1.0);
}

// 1-cycle SRAM dual Clenshaw evaluator returning vec3(value, df_dx, ok).
fn eshkol_sram_eval_1d_diff(slot: u32, x: f32) -> vec3<f32> {
  if (slot >= 12u || !rf_finite(x)) { return vec3<f32>(0.0); }
  let su = sh_eshkol_slot_u[slot];
  if (su.x != 1u) { return vec3<f32>(0.0); }
  let sf = sh_eshkol_slot_f[slot * 2u];
  if (!(x >= sf.x && x <= sf.y)) { return vec3<f32>(0.0); }
  let base = su.y;
  let n = su.z;
  let t = clamp((x - sf.x) * sf.z - 1.0, -1.0, 1.0);
  let two_t = 2.0 * t;
  var b1 = 0.0;
  var b2 = 0.0;
  var d1 = 0.0;
  var d2 = 0.0;
  for (var step = 0u; step + 1u < n; step = step + 1u) {
    let k = n - 1u - step;
    let b0 = two_t * b1 - b2 + sh_eshkol_tbl[base + k];
    let d0 = 2.0 * b1 + two_t * d1 - d2;
    b2 = b1;
    b1 = b0;
    d2 = d1;
    d1 = d0;
  }
  let val = t * b1 - b2 + sh_eshkol_tbl[base];
  let dval_dx = (b1 + t * d1 - d2) * sf.z;
  if (!rf_finite(val) || !rf_finite(dval_dx)) { return vec3<f32>(0.0); }
  return vec3<f32>(val, dval_dx, 1.0);
}

// 1-cycle SRAM zero-stack 2-D nested Clenshaw evaluator returning vec2(value, ok).
fn eshkol_sram_eval_2d(slot: u32, x0: f32, x1: f32) -> vec2<f32> {
  if (slot >= 12u || !rf_finite(x0) || !rf_finite(x1)) { return vec2<f32>(0.0); }
  let su = sh_eshkol_slot_u[slot];
  if (su.x != 2u) { return vec2<f32>(0.0); }
  let sf0 = sh_eshkol_slot_f[slot * 2u];
  let sf1 = sh_eshkol_slot_f[slot * 2u + 1u];
  if (!(x0 >= sf0.x && x0 <= sf0.y) || !(x1 >= sf1.x && x1 <= sf1.y)) { return vec2<f32>(0.0); }
  let base = su.y;
  let n0 = su.z;
  let n1 = su.w;
  let t0 = clamp((x0 - sf0.x) * sf0.z - 1.0, -1.0, 1.0);
  let t1 = clamp((x1 - sf1.x) * sf1.z - 1.0, -1.0, 1.0);
  let two_t0 = 2.0 * t0;
  var b1 = 0.0;
  var b2 = 0.0;
  for (var step = 0u; step + 1u < n0; step = step + 1u) {
    let i = n0 - 1u - step;
    let c_i = eshkol_sram_clenshaw_1d(base + i * n1, n1, t1);
    let b0 = two_t0 * b1 - b2 + c_i;
    b2 = b1;
    b1 = b0;
  }
  let val = t0 * b1 - b2 + eshkol_sram_clenshaw_1d(base, n1, t1);
  if (!rf_finite(val)) { return vec2<f32>(0.0); }
  return vec2<f32>(val, 1.0);
}

fn eshkol_wg_receipt_accum(rec: EshkolLocalReceipt) {
  if (rec.hits > 0u) { atomicAdd(&sh_eshkol_rec[0u], rec.hits); }
  if (rec.exit_lo > 0u) { atomicAdd(&sh_eshkol_rec[1u], rec.exit_lo); }
  if (rec.exit_hi > 0u) { atomicAdd(&sh_eshkol_rec[2u], rec.exit_hi); }
  if (rec.bypass > 0u) { atomicAdd(&sh_eshkol_rec[3u], rec.bypass); }
  if (rec.non_finite > 0u) { atomicAdd(&sh_eshkol_rec[4u], rec.non_finite); }
  if (rec.fallback_debt > 0u) { atomicAdd(&sh_eshkol_rec[5u], rec.fallback_debt); }
  if (rec.max_over_micro > 0u) { atomicMax(&sh_eshkol_rec[6u], rec.max_over_micro); }
}

fn eshkol_wg_receipt_flush(lidx: u32, gid_x: u32) {
  if (lidx < 7u) {
    let v = atomicLoad(&sh_eshkol_rec[lidx]);
    if (v > 0u) {
      if (lidx == 6u) {
        atomicMax(&${t}[6u], v);
      } else {
        atomicAdd(&${t}[lidx], v);
      }
    }
  }
  if (gid_x == 0u) {
    atomicStore(&${t}[7u], ESHKOL_CLOSURE_GEN);
  }
}

fn eshkol_record_non_finite(rec: ptr<function, EshkolLocalReceipt>) {
  (*rec).fallback_debt += 1u;
  (*rec).non_finite += 1u;
  (*rec).max_over_micro = max((*rec).max_over_micro, 1000000u);
}

fn eshkol_record_exit(rec: ptr<function, EshkolLocalReceipt>, x: f32, lo: f32, hi: f32) {
  (*rec).fallback_debt += 1u;
  if (!rf_finite(x)) {
    (*rec).non_finite += 1u;
    (*rec).max_over_micro = max((*rec).max_over_micro, 1000000u);
    return;
  }
  let span = max(1e-12, hi - lo);
  if (x < lo) {
    (*rec).exit_lo += 1u;
    let over = clamp((lo - x) / span, 0.0, 4000.0);
    (*rec).max_over_micro = max((*rec).max_over_micro, u32(over * 1000000.0));
  } else if (x > hi) {
    (*rec).exit_hi += 1u;
    let over = clamp((x - hi) / span, 0.0, 4000.0);
    (*rec).max_over_micro = max((*rec).max_over_micro, u32(over * 1000000.0));
  } else {
    (*rec).non_finite += 1u;
  }
}

const ESHKOL_LN_RHO_LO: f32 = ${Math.fround(ce)};
const ESHKOL_LN_RHO_HI: f32 = ${Math.fround(le)};
const ESHKOL_LN_P_LO: f32 = ${Math.fround(fe)};
const ESHKOL_LN_P_HI: f32 = ${Math.fround(z)};
const ESHKOL_W_E_LO: f32 = ${Math.fround(B)};
const ESHKOL_W_E_HI: f32 = ${Math.fround(V)};

// Eshkol 1-D Chebyshev dew-point closure replacing 12-iteration Wagner bisection.
fn eshkol_iapws_find_t_dew(rho_h2o: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!rf_finite(rho_h2o)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return 273.16;
  }
  if (rho_h2o >= 322.0) { return T_CRIT_H2O; }
  if (rho_h2o <= RHO_VAP_TRIPLE_H2O) { return 273.16; }
  if (!enabled) {
    (*rec).bypass += 1u;
    return iapws_find_t_dew(rho_h2o);
  }
  let ln_rho = clamp(log(rho_h2o), ESHKOL_LN_RHO_LO, ESHKOL_LN_RHO_HI);
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_IAPWS_T_DEW, ln_rho);
  if (r.y == 1.0 && r.x >= 273.0 && r.x <= T_CRIT_H2O + 0.5) {
    (*rec).hits += 1u;
    return clamp(r.x, 273.16, T_CRIT_H2O);
  }
  eshkol_record_exit(rec, rho_h2o, RHO_VAP_TRIPLE_H2O, 322.0);
  return iapws_find_t_dew(rho_h2o);
}

// Eshkol 1-D Chebyshev T_sat(ln P) closure replacing 3-step Wagner Newton.
fn eshkol_iapws_t_sat_k(p_pa: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!rf_finite(p_pa)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return 273.16;
  }
  if (p_pa >= P_CRIT_H2O) { return T_CRIT_H2O; }
  if (p_pa <= 611.657) { return 273.16; }
  if (!enabled) {
    (*rec).bypass += 1u;
    return iapws_t_sat_k(p_pa);
  }
  let ln_p = clamp(log(p_pa), ESHKOL_LN_P_LO, ESHKOL_LN_P_HI);
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_IAPWS_T_SAT, ln_p);
  if (r.y == 1.0 && r.x >= 273.0 && r.x <= T_CRIT_H2O + 0.5) {
    (*rec).hits += 1u;
    return clamp(r.x, 273.16, T_CRIT_H2O);
  }
  eshkol_record_exit(rec, p_pa, 611.657, P_CRIT_H2O);
  return iapws_t_sat_k(p_pa);
}

fn iapws_bisect_two_phase_t(
  rho_h2o: f32,
  c_inert: f32,
  e_vol: f32,
  t_dew: f32,
  t_lo_in: f32,
  t_hi_in: f32
) -> f32 {
  var t_lo = t_lo_in;
  var t_hi = t_hi_in;
  for (var it = 0u; it < 12u; it = it + 1u) {
    let tm = 0.5 * (t_lo + t_hi);
    let e_tot_m = rho_h2o * iapws_water_e_at_t(rho_h2o, tm, t_dew) + c_inert * tm;
    if (e_tot_m < e_vol) { t_lo = tm; } else { t_hi = tm; }
  }
  return 0.5 * (t_lo + t_hi);
}

// Eshkol 2-D Chebyshev seed + safeguarded analytical Eshkol-AD Newton solver
// replacing 12-iteration bisection in the IAPWS-97 two-phase dome (< 0.05 K error).
fn eshkol_iapws_solve_two_phase_t(
  rho_h2o: f32,
  c_inert: f32,
  e_vol: f32,
  t_dew: f32,
  e_273_tot: f32,
  e_dew_tot: f32,
  enabled: bool,
  rec: ptr<function, EshkolLocalReceipt>
) -> f32 {
  if (!rf_finite(rho_h2o) || !rf_finite(c_inert) || !rf_finite(e_vol)
    || !rf_finite(t_dew) || !rf_finite(e_273_tot) || !rf_finite(e_dew_tot)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return 273.16;
  }
  if (!enabled || !(t_dew > 273.161)) {
    if (!enabled) { (*rec).bypass += 1u; }
    return iapws_bisect_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, 273.16, t_dew);
  }

  let e_span = max(1e-3, e_dew_tot - e_273_tot);
  let u_e = clamp((e_vol - e_273_tot) / e_span, 0.0, 1.0);
  let t_lin = 273.16 + u_e * (t_dew - 273.16);
  var t = t_lin;

  if (rho_h2o >= RHO_VAP_TRIPLE_H2O && rho_h2o <= 322.0) {
    let ln_rho = clamp(log(rho_h2o), ESHKOL_LN_RHO_LO, ESHKOL_LN_RHO_HI);
    let w_e = clamp(log(u_e + 0.005), ESHKOL_W_E_LO, ESHKOL_W_E_HI);
    let seed = eshkol_sram_eval_2d(ESHKOL_SLOT_IAPWS_T_DOME_2D, ln_rho, w_e);
    if (seed.y == 1.0 && seed.x >= 260.0 && seed.x <= T_CRIT_H2O + 10.0) {
      (*rec).hits += 1u;
      let w_pure = clamp(1.0 - (c_inert * (t_dew - 273.16)) / e_span, 0.0, 1.0);
      t = clamp(w_pure * seed.x + (1.0 - w_pure) * t_lin, 273.16, t_dew);
    } else {
      eshkol_record_exit(rec, rho_h2o, RHO_VAP_TRIPLE_H2O, 322.0);
    }
  }

  let inv_rho = 1.0 / max(rho_h2o, RHO_VAP_TRIPLE_H2O);
  var b_lo = 273.16;
  var b_hi = t_dew;
  // Up to 4 safeguarded Eshkol-AD Newton steps with 0.01 K early exit holds < 0.05 K
  // across the entire dome (including near-critical saturation and high-inert mixtures).
  for (var it = 0u; it < 4u; it = it + 1u) {
    let s_tau = sqrt(max(0.0, 1.0 - t / T_CRIT_H2O));
    let fl = eshkol_sram_eval_1d_diff(ESHKOL_SLOT_IAPWS_LN_FLAT, s_tau);
    if (fl.z != 1.0 || !(fl.x >= 5.0 && fl.x <= 25.0) || !(fl.y <= 0.0 && fl.y >= -200.0)) {
      eshkol_record_exit(rec, t, 273.16, T_CRIT_H2O);
      return iapws_bisect_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, b_lo, b_hi);
    }
    let f_lat = exp(fl.x);
    let dln_dt = select(0.02, -fl.y / (2.0 * T_CRIT_H2O * max(1e-3, s_tau)), s_tau > 1e-4);
    let df_lat_dt = max(0.0, f_lat * dln_dt);
    let r_l = iapws_rho_liq(t);
    let inv_rl = 1.0 / r_l;
    let v_use = max(inv_rl, inv_rho);
    var dv_dt = 0.0;
    if (inv_rl > inv_rho && r_l > 322.01) {
      let tr = clamp((t - 273.15) / (T_CRIT_H2O - 273.15), 0.0, 1.0);
      let drl_dt = -1000.0 * (0.02 + 0.50 * tr + 1.632 * tr * tr * tr) / (T_CRIT_H2O - 273.15);
      dv_dt = -drl_dt / (r_l * r_l);
    }
    let dv_excess = max(0.0, v_use - 0.001);
    let e_w = 4186.0 * (t - 273.15) + f_lat * dv_excess;
    let de_w_dt = 4186.0 + df_lat_dt * dv_excess + f_lat * dv_dt;
    let e_tot = rho_h2o * e_w + c_inert * t;
    let de_tot_dt = max(1e-3, rho_h2o * de_w_dt + c_inert);
    let dt_step = (e_tot - e_vol) / de_tot_dt;
    if (!rf_finite(f_lat) || !(f_lat > 0.0) || !rf_finite(df_lat_dt)
      || !rf_finite(de_tot_dt) || !rf_finite(dt_step)) {
      eshkol_record_exit(rec, t, 273.16, T_CRIT_H2O);
      return iapws_bisect_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, b_lo, b_hi);
    }
    (*rec).hits += 1u;
    if (e_tot < e_vol) {
      b_lo = max(b_lo, t);
    } else {
      b_hi = min(b_hi, t);
    }
    var t_next = t - dt_step;
    if (t_next > b_hi) {
      t_next = mix(b_lo, b_hi, 0.9);
    } else if (t_next < b_lo) {
      t_next = mix(b_hi, b_lo, 0.9);
    } else if (!(t_next >= b_lo && t_next <= b_hi)) {
      t_next = 0.5 * (b_lo + b_hi);
    }
    t = clamp(t_next, b_lo, b_hi);
    if (abs(dt_step) < 1e-2 || (b_hi - b_lo) < 1e-2) {
      break;
    }
  }
  return t;
}

// Unified H2O + Dalton EOS accelerated by Eshkol 1-D & 2-D Chebyshev closures with
// strict fail-closed validity checks and exact analytic fallback.
fn eshkol_eval_unified_h2o_dalton_eos(
  rho_h2o_in: f32,
  rho_nc_in: f32,
  rho_h2_in: f32,
  rho_solid_c_in: f32,
  e_vol: f32,
  enabled: bool,
  rec: ptr<function, EshkolLocalReceipt>
) -> vec4<f32> {
  if (!rf_finite(rho_h2o_in) || !rf_finite(rho_nc_in) || !rf_finite(rho_h2_in)
    || !rf_finite(rho_solid_c_in) || !rf_finite(e_vol)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return vec4<f32>(101325.0, 300.0, 1.0, 340.0);
  }
  let rho_h2o = max(0.0, rho_h2o_in);
  let rho_nc = max(0.0, rho_nc_in);
  let rho_h2 = max(0.0, rho_h2_in);
  let rho_solid_c = max(0.0, rho_solid_c_in);
  let cv_nc = 717.5;
  let r_nc = 287.0;
  let cv_h2 = 10183.0;
  let r_h2 = 4124.0;
  let c_inert = rho_nc * cv_nc + rho_h2 * cv_h2 + rho_solid_c * cv_nc;

  if (rho_h2o <= 1.0e-4) {
    let t_g = clamp(e_vol / max(1.0e-4, c_inert), 200.0, 50000.0);
    let p_g = (rho_nc * r_nc + rho_h2 * r_h2) * t_g;
    let rho_gas = max(0.02, rho_nc + rho_h2);
    let r_mix = (rho_nc * r_nc + rho_h2 * r_h2) / rho_gas;
    let c_g = sqrt(1.40 * max(100.0, r_mix) * t_g);
    return vec4<f32>(clamp(p_g, 1.0e3, 2.5e8), t_g, 1.0, c_g);
  }

  let t_dew = eshkol_iapws_find_t_dew(rho_h2o, enabled, rec);
  let cv_eff = mix(1540.0, 4186.0, smoothstep(160.0, 520.0, rho_h2o));
  let inv_rho_c = 1.0 / max(rho_h2o, RHO_VAP_TRIPLE_H2O);
  let e_273_w = 4186.0 * 0.01 + ESHKOL_FLAT_TRIPLE_PA * max(0.0, inv_rho_c - 0.001);
  let e_273_tot = rho_h2o * e_273_w + c_inert * 273.16;
  let e_dew_w = iapws_water_e_at_t(rho_h2o, t_dew, t_dew);
  let e_dew_tot = rho_h2o * e_dew_w + c_inert * t_dew;

  var t_eq = 300.0;
  if (e_vol >= e_dew_tot) {
    let t_sup_max = select(3500.0, 50000.0, rho_h2o < 1.0);
    t_eq = clamp(t_dew + (e_vol - e_dew_tot) / max(1.0e-4, rho_h2o * cv_eff + c_inert), t_dew, t_sup_max);
  } else if (e_vol <= e_273_tot) {
    t_eq = clamp(273.16 + (e_vol - e_273_tot) / max(1.0e-4, rho_h2o * 2100.0 + c_inert), 200.0, 273.16);
  } else {
    t_eq = eshkol_iapws_solve_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, e_273_tot, e_dew_tot, enabled, rec);
  }

  var p_w = 0.0;
  var x_w = 1.0;
  let c_vap = sqrt(1.30 * R_H2O_VAP * min(t_eq, 2400.0));
  let c_liq = sqrt(2.5e7 / max(160.0, rho_h2o));
  var c_w = mix(c_vap, c_liq, smoothstep(160.0, 520.0, rho_h2o));
  if (t_eq < t_dew && rho_h2o >= RHO_VAP_TRIPLE_H2O) {
    let r_l = iapws_rho_liq(t_eq);
    let p_s = iapws_p_sat_pa(t_eq);
    if (rho_h2o >= r_l) {
      p_w = p_s + 2.5e7 * ((rho_h2o - r_l) / r_l);
      x_w = 0.0;
      c_w = sqrt(2.5e7 / rho_h2o);
    } else {
      let t_sat = clamp(t_eq, 273.16, T_CRIT_H2O);
      let r_v = min(r_l, p_s / (iapws_z_sat(t_sat) * R_H2O_VAP * t_sat));
      x_w = clamp((1.0 / rho_h2o - 1.0 / r_l) / max(1e-6, 1.0 / r_v - 1.0 / r_l), 0.0, 1.0);
      p_w = p_s;
      c_w = mix(120.0, c_vap, clamp(x_w * 4.0, 0.0, 1.0));
    }
  } else {
    let p_dew = select(rho_h2o * R_H2O_VAP * t_dew, iapws_p_sat_pa(t_dew), rho_h2o >= RHO_VAP_TRIPLE_H2O);
    let p_comp_sup = select(0.0, 2.5e7 * ((rho_h2o - 322.0) / 322.0), rho_h2o > 322.0);
    let z_sup = select(1.0, iapws_z_sat(t_dew), rho_h2o >= RHO_VAP_TRIPLE_H2O);
    p_w = max(0.0, p_dew + p_comp_sup + rho_h2o * R_H2O_VAP * z_sup * (t_eq - t_dew));
    let f_sup_t = smoothstep(T_CRIT_H2O, T_CRIT_H2O + 35.0, t_eq);
    let x_sub = select(0.0, 1.0, rho_h2o < 322.0);
    let hw_sup = 180.0 * f_sup_t;
    let hw_safe = max(1.0e-3, hw_sup);
    x_w = select(x_sub, 1.0 - smoothstep(322.0 - hw_safe, 322.0 + hw_safe, rho_h2o), hw_sup > 1.0e-3);
  }

  let p_gas = (rho_nc * r_nc + rho_h2 * r_h2) * t_eq;
  let rho_gas = rho_nc + rho_h2;
  let r_gas_mix = select(r_nc, (rho_nc * r_nc + rho_h2 * r_h2) / max(1e-4, rho_gas), rho_gas > 1e-4);
  let c_gas = sqrt(1.40 * r_gas_mix * t_eq);
  let y_gas = rho_gas / max(0.02, rho_h2o + rho_gas);
  let p_max_cap = select(80.0e6, 2.5e8, rho_h2o < 1.0);
  return vec4<f32>(clamp(p_w + p_gas, 1.0e3, p_max_cap), t_eq, x_w, mix(c_w, c_gas, y_gas));
}

// Eshkol 1-D Chebyshev Bosch-Hale (1992 Table IV) reactivities in m^3/s
// with fail-closed envelope exit recording + exact analytic fallback!
fn eshkol_bosch_hale_dt_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_dt_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${H}, ${U});
    return 0.0;
  }
  if (t_kev_in < ${H} || t_kev_in > ${U}) {
    eshkol_record_exit(rec, t_kev_in, ${H}, ${U});
    return bosch_hale_dt_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DT, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${H}, ${U});
  return bosch_hale_dt_m3s(t_kev_in);
}

fn eshkol_bosch_hale_dd_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> vec2<f32> {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_dd_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${H}, ${U});
    return vec2<f32>(0.0);
  }
  if (t_kev_in < ${H} || t_kev_in > ${U}) {
    eshkol_record_exit(rec, t_kev_in, ${H}, ${U});
    return bosch_hale_dd_m3s(t_kev_in);
  }
  let ln_t = log(t_kev_in);
  let r1 = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DDN, ln_t);
  let r2 = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DDP, ln_t);
  if (r1.y == 1.0 && r2.y == 1.0 && r1.x <= 0.0 && r2.x <= 0.0) {
    let sv1 = exp(r1.x);
    let sv2 = exp(r2.x);
    if (rf_finite(sv1) && sv1 >= 0.0 && rf_finite(sv2) && sv2 >= 0.0) {
      (*rec).hits += 2u;
      return vec2<f32>(sv1, sv2);
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${H}, ${U});
  return bosch_hale_dd_m3s(t_kev_in);
}

fn eshkol_bosch_hale_dhe3_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_dhe3_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${W}, ${G});
    return 0.0;
  }
  if (t_kev_in < ${W} || t_kev_in > ${G}) {
    eshkol_record_exit(rec, t_kev_in, ${W}, ${G});
    return bosch_hale_dhe3_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DHE3, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${W}, ${G});
  return bosch_hale_dhe3_m3s(t_kev_in);
}

fn eshkol_bosch_hale_tt_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_tt_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${pe}, ${me});
    return 0.0;
  }
  if (t_kev_in < ${pe} || t_kev_in > ${me}) {
    eshkol_record_exit(rec, t_kev_in, ${pe}, ${me});
    return bosch_hale_tt_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_TT, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${pe}, ${me});
  return bosch_hale_tt_m3s(t_kev_in);
}

fn eshkol_bosch_hale_he3he3_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_he3he3_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${K}, ${q});
    return 0.0;
  }
  if (t_kev_in < ${K} || t_kev_in > ${q}) {
    eshkol_record_exit(rec, t_kev_in, ${K}, ${q});
    return bosch_hale_he3he3_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_HE3HE3, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${K}, ${q});
  return bosch_hale_he3he3_m3s(t_kev_in);
}

fn eshkol_nevins_swain_pb11_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return nevins_swain_pb11_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${J}, ${he});
    return 0.0;
  }
  if (t_kev_in < ${J} || t_kev_in > ${he}) {
    eshkol_record_exit(rec, t_kev_in, ${J}, ${he});
    return nevins_swain_pb11_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_NEVINS_PB11, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${J}, ${he});
  return nevins_swain_pb11_m3s(t_kev_in);
}
`}var Ie=`peercompute.ulg.schroeder-field-tree-gpu.v1`,Le=16,Re=1600,ze=256,Be=64,Ve=0,He=16,Ue=32,We=48,Ge=63,Ke=`
struct SchroederLevelDesc {
  domain_min: vec4<f32>, // xyz = minM, w = f32(global_level)
  domain_max: vec4<f32>, // xyz = maxM, w = min(dx, dy, dz)
  inv_span: vec4<f32>,   // xyz = 1 / max(1e-4, maxM - minM), w = f32(slot_idx)
  spacing: vec4<f32>,    // xyz = dx, dy, dz, w = has_parent (1.0/0.0)
  child_min: vec4<f32>,  // xyz = inner child exclusion minM (or +1e9), w = has_child (1.0/0.0)
  child_max: vec4<f32>,  // xyz = inner child exclusion maxM (or -1e9), w = f32(order_idx)
};

struct SchroederTreeMeta {
  dims: vec4<u32>,       // x = nx, y = ny, z = nz, w = level_stride_cells
  counts: vec4<u32>,     // x = active_levels (1..16), y = base_slot (0), z = coarsest_slot, w = eos_mode
  ambient: vec4<f32>,    // x = p_amb, y = t_amb, z = rho_amb, w = cv_amb
  levels: array<SchroederLevelDesc, 16>,
};
`,qe=`
${S}
${x}
${b}
${M}

struct CoupleParams {
  u0: vec4<u32>,      // x = nx, y = ny, z = nz, w = level_stride_cells
  u1: vec4<u32>,      // x = src_slot, y = dst_slot, z = mode (0=restrict_int, 1=restrict_full, 2=prolong_bnd, 3=prolong_full, 4=init_amb), w = eos_mode
  src_min: vec4<f32>, // xyz = src domain_min, w = p_amb
  src_dx: vec4<f32>,  // xyz = src dx,dy,dz, w = t_amb
  dst_min: vec4<f32>, // xyz = dst domain_min, w = rho_amb
  dst_dx: vec4<f32>,  // xyz = dst dx,dy,dz, w = cv_amb
};

@group(0) @binding(0) var<uniform> cp: CoupleParams;
@group(0) @binding(1) var<storage, read_write> fluid_atlas: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read_write> nuc_atlas: array<UnifiedNeutronCell>;
@group(0) @binding(3) var<storage, read_write> em_atlas: array<UnifiedEmCell>;

fn sc_idx(slot: u32, ix: u32, iy: u32, iz: u32) -> u32 {
  return slot * cp.u0.w + (iz * cp.u0.y + iy) * cp.u0.x + ix;
}

fn sc_recompute_prim(cons0: vec4<f32>, cons1: vec4<f32>, prim_avg: vec4<f32>) -> vec4<f32> {
  let rho = max(0.05, cons0.x);
  let u = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(u, u);
  let e_int = max(2.0e4, (cons1.x - ke) / rho);
  let eos_mode = cp.u1.w;
  let has_hydrocarbon = (cons1.y > 1.0e-4 || cons1.w > 1.0e-4) && eos_mode != 0u;
  if (eos_mode == 0u && !has_hydrocarbon) {
    // Strictly dogfood the exact canonical IAPWS-97 / Dalton EOS used by FVM so restriction & prolongation
    // produce ZERO pressure/temperature EOS discontinuity across Schroeder levels!
    let rho_nc = max(0.0, cons1.z);
    let rho_h2 = max(0.0, cons1.w);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2);
    let prim = eval_unified_h2o_dalton_eos(rho_h2o, rho_nc, rho_h2, 0.0, max(500.0, rho * e_int));
    return vec4<f32>(prim.x, prim.y, prim.z, 1.0);
  }
  let cv = 287.0 / 0.34;
  let t_k = clamp(e_int / cv, 220.0, 4000.0);
  let p_pa = clamp(rho * 287.0 * t_k, 1.0e4, 3.5e7);
  let z_f = clamp(cons1.w / rho, 0.0, 1.0);
  return vec4<f32>(p_pa, t_k, z_f, 1.0);
}

@compute @workgroup_size(4, 4, 4)
fn schroeder_init_level_ambient(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let dst = sc_idx(cp.u1.y, gid.x, gid.y, gid.z);
  let p_amb = cp.src_min.w;
  let t_amb = cp.src_dx.w;
  let rho_amb = cp.dst_min.w;
  let cv_amb = cp.dst_dx.w;
  let e_amb = rho_amb * cv_amb * t_amb;

  var fc: UnifiedFluidCell;
  fc.cons0 = vec4<f32>(rho_amb, 0.0, 0.0, 0.0);
  fc.cons1 = vec4<f32>(e_amb, 0.0, rho_amb, 0.0);
  fc.prim = vec4<f32>(p_amb, t_amb, 0.0, 1.0);
  fc.aux = vec4<f32>(1.0, 0.0, p_amb, 0.0);
  fluid_atlas[dst] = fc;

  var nc: UnifiedNeutronCell;
  nc.phi_p = vec4<f32>(0.0);
  nc.prec0 = vec4<f32>(0.0);
  nc.prec1 = vec4<f32>(0.0);
  nc.comp = vec4<f32>(0.0);
  nuc_atlas[dst] = nc;

  var ec: UnifiedEmCell;
  ec.b_psi = vec4<f32>(0.0);
  ec.j_eta = vec4<f32>(0.0, 0.0, 0.0, 1.0e6);
  ec.te_ti = vec4<f32>(0.0);
  em_atlas[dst] = ec;
}

// Conservative volume-overlap Fine -> Coarse restriction for Fluid (exact 1/8 average when 2:1 aligned!)
@compute @workgroup_size(4, 4, 4)
fn schroeder_restrict_fluid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;
  let is_full = cp.u1.z == 1u;
  // Exact Berger-Colella 2-cell fine inset (1 coarse buffer cell between fine->coarse restriction
  // and coarse->fine ghost prolongation) guarantees strict energy/mass conservation with ZERO boundary self-echo!
  let inset_xz = select(2i, 0i, is_full);
  let inset_top = select(2i, 0i, is_full);

  let d0 = cp.dst_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * cp.dst_dx.xyz;
  let d1 = d0 + cp.dst_dx.xyz;
  let dst_vol = max(1.0e-12, cp.dst_dx.x * cp.dst_dx.y * cp.dst_dx.z);

  let s_min_i = vec3<i32>(inset_xz, 0i, inset_xz);
  let s_max_i = vec3<i32>(i32(nx) - 1i - inset_xz, i32(ny) - 1i - inset_top, i32(nz) - 1i - inset_xz);
  let i0 = max(s_min_i, vec3<i32>(floor((d0 - cp.src_min.xyz) / cp.src_dx.xyz)));
  let i1 = min(s_max_i, vec3<i32>(ceil((d1 - cp.src_min.xyz) / cp.src_dx.xyz)) - vec3<i32>(1i));
  if (i0.x > i1.x || i0.y > i1.y || i0.z > i1.z) { return; }

  var w_tot = 0.0;
  var w_open = 0.0;
  var c0_acc = vec4<f32>(0.0);
  var c1_acc = vec4<f32>(0.0);
  var p_acc = vec4<f32>(0.0);
  var aux_x_acc = 0.0;
  var aux_y_acc = 0.0;
  var aux_z_max = cp.src_min.w;
  var aux_w_acc = 0.0;

  for (var sz = i0.z; sz <= i1.z; sz = sz + 1i) {
    let oz = max(0.0, min(d1.z, cp.src_min.z + f32(sz + 1i) * cp.src_dx.z) - max(d0.z, cp.src_min.z + f32(sz) * cp.src_dx.z));
    if (oz <= 0.0) { continue; }
    for (var sy = i0.y; sy <= i1.y; sy = sy + 1i) {
      let oy = max(0.0, min(d1.y, cp.src_min.y + f32(sy + 1i) * cp.src_dx.y) - max(d0.y, cp.src_min.y + f32(sy) * cp.src_dx.y));
      if (oy <= 0.0) { continue; }
      for (var sx = i0.x; sx <= i1.x; sx = sx + 1i) {
        let ox = max(0.0, min(d1.x, cp.src_min.x + f32(sx + 1i) * cp.src_dx.x) - max(d0.x, cp.src_min.x + f32(sx) * cp.src_dx.x));
        let ov = ox * oy * oz;
        if (ov <= 0.0) { continue; }
        w_tot = w_tot + ov;
        let fc = fluid_atlas[sc_idx(src_slot, u32(sx), u32(sy), u32(sz))];
        if (fc.prim.w > 0.5) {
          w_open = w_open + ov;
          c0_acc = c0_acc + fc.cons0 * ov;
          c1_acc = c1_acc + fc.cons1 * ov;
          p_acc = p_acc + fc.prim * ov;
          aux_x_acc = aux_x_acc + fc.aux.x * ov;
          aux_y_acc = aux_y_acc + max(0.0, fc.aux.y) * ov;
          aux_z_max = max(aux_z_max, fc.aux.z);
          aux_w_acc = aux_w_acc + fc.aux.w * ov;
        }
      }
    }
  }

  let cov = w_tot / dst_vol;
  // Strictly restrict full 2x2x2 covered interior coarse cells (cov >= 0.85) so the 1-cell coarse buffer
  // ring stays disjoint from the fine ghost collar (strict Berger-Colella energy/mass conservation!).
  if (cov < select(0.85, 0.25, is_full)) { return; }
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  var out_c = fluid_atlas[dst_idx];
  if (w_open > 1.0e-12) {
    let inv_w = 1.0 / w_open;
    let c0_new = c0_acc * inv_w;
    let c1_new = c1_acc * inv_w;
    let p_avg = p_acc * inv_w;
    out_c.cons0 = c0_new;
    out_c.cons1 = c1_new;
    out_c.prim = sc_recompute_prim(c0_new, c1_new, p_avg);
    out_c.aux = vec4<f32>(aux_x_acc * inv_w, aux_y_acc * inv_w, max(out_c.prim.x, aux_z_max), aux_w_acc * inv_w);
    fluid_atlas[dst_idx] = out_c;
  } else if (is_full && cov >= 0.85) {
    out_c.prim.w = 0.0;
    fluid_atlas[dst_idx] = out_c;
  }
}

// Conservative trilinear Coarse -> Fine prolongation for Fluid (boundary collar OR full-grid refinement init)
@compute @workgroup_size(4, 4, 4)
fn schroeder_prolongate_fluid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let is_full = cp.u1.z == 3u;
  if (!is_full) {
    // Exact 2-fine-cell (= 1 coarse parent cell) Berger-Colella ghost collar matching inset=2 restriction:
    // ZERO unrestricted gap cells between fine interior (2..nx-3, 0..ny-3, 2..nz-3) and parent buffer ring!
    let on_collar = (gid.x <= 1u || gid.x + 2u >= nx || gid.y + 2u >= ny || gid.z <= 1u || gid.z + 2u >= nz);
    if (!on_collar) { return; }
  }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  let existing = fluid_atlas[dst_idx];
  if (!is_full && existing.prim.w < 0.5) { return; }

  let p_w = cp.dst_min.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * cp.dst_dx.xyz;
  let s_coord = (p_w - cp.src_min.xyz) / cp.src_dx.xyz - vec3<f32>(0.5);
  let i0 = clamp(vec3<i32>(floor(s_coord)), vec3<i32>(0i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let i1 = min(i0 + vec3<i32>(1i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let f = clamp(s_coord - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));

  var w_sum = 0.0;
  var c0_acc = vec4<f32>(0.0);
  var c1_acc = vec4<f32>(0.0);
  var p_acc = vec4<f32>(0.0);
  var aux_x = 0.0;
  var aux_y = 0.0;
  var aux_z = cp.src_min.w;
  var aux_w = 0.0;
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
        let sc = fluid_atlas[sc_idx(src_slot, cx, cy, cz)];
        if (sc.prim.w > 0.5) {
          w_sum = w_sum + wt;
          c0_acc = c0_acc + sc.cons0 * wt;
          c1_acc = c1_acc + sc.cons1 * wt;
          p_acc = p_acc + sc.prim * wt;
          aux_x = aux_x + sc.aux.x * wt;
          aux_y = aux_y + max(0.0, sc.aux.y) * wt;
          aux_z = max(aux_z, sc.aux.z);
          aux_w = aux_w + sc.aux.w * wt;
        }
      }
    }
  }
  if (w_sum <= 1.0e-6) { return; }
  let inv_w = 1.0 / w_sum;
  let c0_new = c0_acc * inv_w;
  let c1_new = c1_acc * inv_w;
  let prim_new = sc_recompute_prim(c0_new, c1_new, p_acc * inv_w);
  var out_c = existing;
  if (is_full) {
    out_c.cons0 = c0_new;
    out_c.cons1 = c1_new;
    out_c.prim = prim_new;
    out_c.aux = vec4<f32>(aux_x * inv_w, aux_y * inv_w, max(prim_new.x, aux_z), aux_w * inv_w);
  } else {
    // Exact Berger-Colella coarse-to-fine ghost collar Dirichlet copy: eliminates stale collar pressure/heat ratchets!
    out_c.cons0 = c0_new;
    out_c.cons1 = c1_new;
    out_c.prim = prim_new;
    out_c.aux.y = aux_y * inv_w;
    out_c.aux.z = max(prim_new.x, aux_z);
  }
  fluid_atlas[dst_idx] = out_c;
}

// Conservative Fine -> Coarse restriction for 2-Group Neutronics
@compute @workgroup_size(4, 4, 4)
fn schroeder_restrict_neutron(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;
  let is_full = cp.u1.z == 1u;
  // Exact Berger-Colella 2-cell fine inset (1 coarse buffer cell between fine->coarse restriction
  // and coarse->fine ghost prolongation) guarantees strict energy/mass conservation with ZERO boundary self-echo!
  let inset_xz = select(2i, 0i, is_full);
  let inset_top = select(2i, 0i, is_full);

  let d0 = cp.dst_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * cp.dst_dx.xyz;
  let d1 = d0 + cp.dst_dx.xyz;
  let dst_vol = max(1.0e-12, cp.dst_dx.x * cp.dst_dx.y * cp.dst_dx.z);

  let s_min_i = vec3<i32>(inset_xz, 0i, inset_xz);
  let s_max_i = vec3<i32>(i32(nx) - 1i - inset_xz, i32(ny) - 1i - inset_top, i32(nz) - 1i - inset_xz);
  let i0 = max(s_min_i, vec3<i32>(floor((d0 - cp.src_min.xyz) / cp.src_dx.xyz)));
  let i1 = min(s_max_i, vec3<i32>(ceil((d1 - cp.src_min.xyz) / cp.src_dx.xyz)) - vec3<i32>(1i));
  if (i0.x > i1.x || i0.y > i1.y || i0.z > i1.z) { return; }

  var w_tot = 0.0;
  var phi_acc = vec3<f32>(0.0);
  var keff_max = 0.0;
  var prec0_acc = vec4<f32>(0.0);
  var prec1_acc = vec2<f32>(0.0);
  for (var sz = i0.z; sz <= i1.z; sz = sz + 1i) {
    let oz = max(0.0, min(d1.z, cp.src_min.z + f32(sz + 1i) * cp.src_dx.z) - max(d0.z, cp.src_min.z + f32(sz) * cp.src_dx.z));
    if (oz <= 0.0) { continue; }
    for (var sy = i0.y; sy <= i1.y; sy = sy + 1i) {
      let oy = max(0.0, min(d1.y, cp.src_min.y + f32(sy + 1i) * cp.src_dx.y) - max(d0.y, cp.src_min.y + f32(sy) * cp.src_dx.y));
      if (oy <= 0.0) { continue; }
      for (var sx = i0.x; sx <= i1.x; sx = sx + 1i) {
        let ox = max(0.0, min(d1.x, cp.src_min.x + f32(sx + 1i) * cp.src_dx.x) - max(d0.x, cp.src_min.x + f32(sx) * cp.src_dx.x));
        let ov = ox * oy * oz;
        if (ov <= 0.0) { continue; }
        w_tot = w_tot + ov;
        let nc = nuc_atlas[sc_idx(src_slot, u32(sx), u32(sy), u32(sz))];
        phi_acc = phi_acc + nc.phi_p.xyz * ov;
        keff_max = max(keff_max, nc.phi_p.w);
        prec0_acc = prec0_acc + nc.prec0 * ov;
        prec1_acc = prec1_acc + nc.prec1.xy * ov;
      }
    }
  }
  if (w_tot / dst_vol < select(0.85, 0.25, is_full)) { return; }
  let inv_w = 1.0 / max(1.0e-12, w_tot);
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  var out_n = nuc_atlas[dst_idx];
  out_n.phi_p = vec4<f32>(phi_acc * inv_w, keff_max);
  out_n.prec0 = prec0_acc * inv_w;
  out_n.prec1 = vec4<f32>(prec1_acc * inv_w, out_n.prec1.z, out_n.prec1.w);
  nuc_atlas[dst_idx] = out_n;
}

// Coarse -> Fine trilinear prolongation for 2-Group Neutronics (outer ghost shell OR full fine init)
@compute @workgroup_size(4, 4, 4)
fn schroeder_prolongate_neutron(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let is_full = cp.u1.z == 3u;
  if (!is_full) {
    // Exact 2-fine-cell (= 1 coarse parent cell) Berger-Colella ghost collar matching inset=2 restriction:
    // ZERO unrestricted gap cells between fine interior (2..nx-3, 0..ny-3, 2..nz-3) and parent buffer ring!
    let on_collar = (gid.x <= 1u || gid.x + 2u >= nx || gid.y + 2u >= ny || gid.z <= 1u || gid.z + 2u >= nz);
    if (!on_collar) { return; }
  }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;
  let p_w = cp.dst_min.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * cp.dst_dx.xyz;
  let s_coord = (p_w - cp.src_min.xyz) / cp.src_dx.xyz - vec3<f32>(0.5);
  let i0 = clamp(vec3<i32>(floor(s_coord)), vec3<i32>(0i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let i1 = min(i0 + vec3<i32>(1i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let f = clamp(s_coord - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));

  var phi_acc = vec3<f32>(0.0);
  var prec0_acc = vec4<f32>(0.0);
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
        let sc = nuc_atlas[sc_idx(src_slot, cx, cy, cz)];
        phi_acc = phi_acc + sc.phi_p.xyz * wt;
        prec0_acc = prec0_acc + sc.prec0 * wt;
      }
    }
  }
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  var out_n = nuc_atlas[dst_idx];
  out_n.phi_p = vec4<f32>(phi_acc.x, phi_acc.y, select(out_n.phi_p.z, phi_acc.z, is_full), out_n.phi_p.w);
  if (is_full) {
    out_n.prec0 = prec0_acc;
  }
  nuc_atlas[dst_idx] = out_n;
}

// Conservative Fine -> Coarse restriction for EM (B, J, Plasma)
@compute @workgroup_size(4, 4, 4)
fn schroeder_restrict_em(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;

  let d0 = cp.dst_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * cp.dst_dx.xyz;
  let d1 = d0 + cp.dst_dx.xyz;
  let dst_vol = max(1.0e-12, cp.dst_dx.x * cp.dst_dx.y * cp.dst_dx.z);
  let i0 = max(vec3<i32>(0i), vec3<i32>(floor((d0 - cp.src_min.xyz) / cp.src_dx.xyz)));
  let i1 = min(vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i), vec3<i32>(ceil((d1 - cp.src_min.xyz) / cp.src_dx.xyz)) - vec3<i32>(1i));
  if (i0.x > i1.x || i0.y > i1.y || i0.z > i1.z) { return; }

  var w_tot = 0.0;
  var b_acc = vec4<f32>(0.0);
  var j_acc = vec4<f32>(0.0);
  var t_acc = vec3<f32>(0.0);
  var best_ne = 0.0;
  var best_fuel_code = 0.0;
  for (var sz = i0.z; sz <= i1.z; sz = sz + 1i) {
    let oz = max(0.0, min(d1.z, cp.src_min.z + f32(sz + 1i) * cp.src_dx.z) - max(d0.z, cp.src_min.z + f32(sz) * cp.src_dx.z));
    if (oz <= 0.0) { continue; }
    for (var sy = i0.y; sy <= i1.y; sy = sy + 1i) {
      let oy = max(0.0, min(d1.y, cp.src_min.y + f32(sy + 1i) * cp.src_dx.y) - max(d0.y, cp.src_min.y + f32(sy) * cp.src_dx.y));
      if (oy <= 0.0) { continue; }
      for (var sx = i0.x; sx <= i1.x; sx = sx + 1i) {
        let ox = max(0.0, min(d1.x, cp.src_min.x + f32(sx + 1i) * cp.src_dx.x) - max(d0.x, cp.src_min.x + f32(sx) * cp.src_dx.x));
        let ov = ox * oy * oz;
        if (ov <= 0.0) { continue; }
        w_tot = w_tot + ov;
        let ec = em_atlas[sc_idx(src_slot, u32(sx), u32(sy), u32(sz))];
        b_acc = b_acc + ec.b_psi * ov;
        j_acc = j_acc + ec.j_eta * ov;
        t_acc = t_acc + ec.te_ti.xyz * ov;
        if (ec.te_ti.z > best_ne) {
          best_ne = ec.te_ti.z;
          best_fuel_code = ec.te_ti.w;
        }
      }
    }
  }
  if (w_tot / dst_vol < 0.5) { return; }
  let inv_w = 1.0 / max(1.0e-12, w_tot);
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  var out_e: UnifiedEmCell;
  out_e.b_psi = b_acc * inv_w;
  out_e.j_eta = j_acc * inv_w;
  out_e.te_ti = vec4<f32>(t_acc * inv_w, best_fuel_code);
  em_atlas[dst_idx] = out_e;
}

// Coarse -> Fine full trilinear prolongation for EM (on fine-level refinement init)
@compute @workgroup_size(4, 4, 4)
fn schroeder_prolongate_em(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;
  let p_w = cp.dst_min.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * cp.dst_dx.xyz;
  let s_coord = (p_w - cp.src_min.xyz) / cp.src_dx.xyz - vec3<f32>(0.5);
  let i0 = clamp(vec3<i32>(floor(s_coord)), vec3<i32>(0i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let i1 = min(i0 + vec3<i32>(1i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let f = clamp(s_coord - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));

  var b_acc = vec4<f32>(0.0);
  var j_acc = vec4<f32>(0.0);
  var t_acc = vec4<f32>(0.0);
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
        let sc = em_atlas[sc_idx(src_slot, cx, cy, cz)];
        b_acc = b_acc + sc.b_psi * wt;
        j_acc = j_acc + sc.j_eta * wt;
        t_acc = t_acc + sc.te_ti * wt;
      }
    }
  }
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  var out_e: UnifiedEmCell;
  out_e.b_psi = b_acc;
  out_e.j_eta = j_acc;
  out_e.te_ti = t_acc;
  em_atlas[dst_idx] = out_e;
}
`,Je=new WeakMap;function Ye(e){let t=Je.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-ss-tree-couple-wgsl`,code:qe}),r=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`,hasDynamicOffset:!0,minBindingSize:96}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),i=e.createPipelineLayout({bindGroupLayouts:[r]}),a=t=>e.createComputePipeline({label:`ulg-ss-tree-${t}`,layout:i,compute:{module:n,entryPoint:t}});return t={bgl:r,initAmb:a(`schroeder_init_level_ambient`),restrictFluid:a(`schroeder_restrict_fluid`),prolongateFluid:a(`schroeder_prolongate_fluid`),restrictNeutron:a(`schroeder_restrict_neutron`),prolongateNeutron:a(`schroeder_prolongate_neutron`),restrictEm:a(`schroeder_restrict_em`),prolongateEm:a(`schroeder_prolongate_em`)},Je.set(e,t),t}function Xe(e,{label:t=`ulg-ss-tree`,gridDims:r=[24,22,24],domainMinM:i=[-1.75,0,-1.75],domainMaxM:o=[1.75,2.5,1.75],rootGlobalLevel:s=0,chartScaleM:c=1,chartOriginM:l=[0,0,0],eosMode:u=0,ambientPressurePa:d=101325,ambientTempK:f=300,gravityY:p=-9.81,hasFluid:m=!0,hasNeutrons:h=!0,hasEm:g=!0,hasSolidVoxels:_=!0,fluidCellsInit:v=null,emCellsInit:y=null,neutronCellsInit:b=null,maxResidentLevels:x=Le}={}){let S=Math.max(-64,Math.min(96,Math.trunc(Number(s)||0))),C=Number.isFinite(Number(c))&&Number(c)>0?Number(c):1,w=[Number(l?.[0])||0,Number(l?.[1])||0,Number(l?.[2])||0],T=Math.max(4,Math.trunc(Number(r[0])||24)),E=Math.max(4,Math.trunc(Number(r[1])||22)),D=Math.max(4,Math.trunc(Number(r[2])||24)),O=T*E*D,A=Math.ceil(O/16)*16,j=O*64,M=A*64,N=O*64,ne=A*64,P=O*48,re=A*48,ie=O*128,F=A*128,ae=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024,oe=Math.max(1,Math.min(Le,Math.floor(Math.min(ae,64*1024*1024)/Math.max(M,ne,re,F)))),I=Math.max(1,Math.min(oe,Math.trunc(Number(x)||Le))),L=k.STORAGE|k.COPY_DST|k.COPY_SRC,se=(n,r)=>{let i=Math.max(256,Math.ceil(r/256)*256);if(i>ae)throw RangeError(`SchroederFieldTree buffer ${n} (${i} B) exceeds maxStorageBufferBindingSize (${ae} B)`);return e.createBuffer({label:`${t}-${n}`,size:i,usage:L})},R=1,ce=0,le=!1,ue=[],de=se(`fluid-atlas-a`,m?M*R:256),fe=se(`fluid-atlas-b`,m?M*R:256),z=se(`neutron-atlas-a`,h?ne*R:256),B=se(`neutron-atlas-b`,h?ne*R:256),V=se(`em-atlas-a`,g?re*R:256),H=se(`solid-vox-atlas`,_?F*R:256),U=e.createBuffer({label:`${t}-grid-headers`,size:Le*256,usage:k.UNIFORM|k.COPY_DST}),W=e.createBuffer({label:`${t}-meta`,size:Re,usage:k.UNIFORM|k.COPY_DST}),G=e.createBuffer({label:`${t}-scale-charts`,size:4096,usage:k.STORAGE|k.COPY_DST|k.COPY_SRC}),pe=e.createBuffer({label:`${t}-couple-params`,size:Be*ze,usage:k.UNIFORM|k.COPY_DST}),me=(t,n,r)=>{if(!n)return;let i=Math.min(n.byteLength,r),a=ArrayBuffer.isView(n)?new Uint8Array(n.buffer,n.byteOffset,i):new Uint8Array(n,0,i);e.queue.writeBuffer(t,0,a)};m&&v&&(me(de,v,j),me(fe,v,j)),g&&y&&me(V,y,P),h&&b&&(me(z,b,N),me(B,b,N));let K=[Number(i[0])||0,Number(i[1])||0,Number(i[2])||0],q=[Number(o[0])||1,Number(o[1])||1,Number(o[2])||1],J=(e,t,n,r,i)=>{let a=Math.max(1e-4,(i[0]-r[0])/T),o=Math.max(1e-4,(i[1]-r[1])/E),s=Math.max(1e-4,(i[2]-r[2])/D);return{slotIdx:e,chartId:t,globalLevel:n,domainMinM:[r[0],r[1],r[2]],domainMaxM:[i[0],i[1],i[2]],dx:a,dy:o,dz:s,childMinM:[1e9,1e9,1e9],childMaxM:[-1e9,-1e9,-1e9],idleEpochs:0,liveMaxWaveSpeedMs:0,liveMaxWindSpeedMs:0}},he=Math.max(1e-4,Math.min((q[0]-K[0])/T,(q[1]-K[1])/E,(q[2]-K[2])/D)),Y=ee({referenceSpacingM:he*C,rootGlobalBaseLevel:S,rootLocalMinLevel:0,rootLocalMaxLevel:0,maxActiveCharts:64,minIdleEpochsBeforeRetire:12});Y.setChartOccupancy(0,O);let ge=te({initialActiveLevelCount:1,minActiveLevelCount:1,maxActiveLevelCount:I,targetSyncHz:30,stepsPerSchedule:1,refineHoldSchedules:2,coarsenHoldSchedules:8}),X=[J(0,0,S,K,q)],_e=0,ve=0,ye=0,be=1,xe=q[0]-K[0],Se=0,Ce=1/60,we=d,Te=f,Ee=p,De=Ye(e),Oe=null,ke=-1;function Ae(){return Oe&&ke===ce?Oe:(Oe=e.createBindGroup({layout:De.bgl,entries:[{binding:0,resource:{buffer:pe,offset:0,size:96}},{binding:1,resource:{buffer:de}},{binding:2,resource:{buffer:z}},{binding:3,resource:{buffer:V}}]}),ke=ce,Oe)}function je(){X.sort((e,t)=>e.globalLevel-t.globalLevel);for(let e=0;e<X.length;e+=1){let t=X[e];if(e>0){let n=X[e-1];t.childMinM=[n.domainMinM[0],n.domainMinM[1],n.domainMinM[2]],t.childMaxM=[n.domainMaxM[0],n.domainMaxM[1],n.domainMaxM[2]]}else t.childMinM=[1e9,1e9,1e9],t.childMaxM=[-1e9,-1e9,-1e9]}let t=X[X.length-1],r=Math.max(t.domainMaxM[0]-t.domainMinM[0],t.domainMaxM[2]-t.domainMinM[2]);X.length>be&&(be=X.length),r>xe&&(xe=r);let i=n(Y.snapshotAtlas()),a=Math.min(i.byteLength,4096);e.queue.writeBuffer(G,0,i.buffer,i.byteOffset,a),Ke(Ce,Se),Qe()}let Z=new ArrayBuffer(64),Me=new Uint32Array(Z,0,4),Ne=new Float32Array(Z,16,12),Pe=new ArrayBuffer(Re),Fe=new Uint32Array(Pe),Q=new Float32Array(Pe);function Ke(t=Ce,n=Se,r=null){if(le)return;Ce=Math.max(1e-6,Number(t)||1/60),Se=Number(n)||0,r&&(Number.isFinite(Number(r.ambientPressurePa))&&(we=Number(r.ambientPressurePa)),Number.isFinite(Number(r.ambientTempK))&&(Te=Number(r.ambientTempK)),Number.isFinite(Number(r.gravityY))&&(Ee=Number(r.gravityY)));for(let t=0;t<X.length;t+=1){let n=X[t];Me[0]=T>>>0,Me[1]=E>>>0,Me[2]=D>>>0,Me[3]=O>>>0,Ne[0]=n.domainMinM[0],Ne[1]=n.domainMinM[1],Ne[2]=n.domainMinM[2],Ne[3]=Ce,Ne[4]=n.dx,Ne[5]=n.dy,Ne[6]=n.dz,Ne[7]=Ee,Ne[8]=u,Ne[9]=we,Ne[10]=Te,Ne[11]=Se,e.queue.writeBuffer(U,n.slotIdx*256,Z)}let i=Math.max(1e3,we),a=Math.max(200,Te),o=Math.max(.05,i/(287*a)),s=u===0?717.5:287/.34;Fe.fill(0),Fe[0]=T>>>0,Fe[1]=E>>>0,Fe[2]=D>>>0,Fe[3]=A>>>0,Fe[4]=X.length>>>0,Fe[5]=0,Fe[6]=X[X.length-1].slotIdx>>>0,Fe[7]=u>>>0,Q[8]=i,Q[9]=a,Q[10]=o,Q[11]=s;for(let e=0;e<X.length&&e<Le;e+=1){let t=X[e],n=12+e*24,r=Math.max(1e-4,t.domainMaxM[0]-t.domainMinM[0]),i=Math.max(1e-4,t.domainMaxM[1]-t.domainMinM[1]),a=Math.max(1e-4,t.domainMaxM[2]-t.domainMinM[2]);Q[n+0]=t.domainMinM[0],Q[n+1]=t.domainMinM[1],Q[n+2]=t.domainMinM[2],Q[n+3]=t.globalLevel,Q[n+4]=t.domainMaxM[0],Q[n+5]=t.domainMaxM[1],Q[n+6]=t.domainMaxM[2],Q[n+7]=Math.min(t.dx,t.dy,t.dz),Q[n+8]=1/r,Q[n+9]=1/i,Q[n+10]=1/a,Q[n+11]=t.slotIdx,Q[n+12]=t.dx,Q[n+13]=t.dy,Q[n+14]=t.dz,Q[n+15]=+(e+1<X.length),Q[n+16]=t.childMinM[0],Q[n+17]=t.childMinM[1],Q[n+18]=t.childMinM[2],Q[n+19]=+(e>0),Q[n+20]=t.childMaxM[0],Q[n+21]=t.childMaxM[1],Q[n+22]=t.childMaxM[2],Q[n+23]=e}e.queue.writeBuffer(W,0,Pe)}let qe=new ArrayBuffer(96),Je=new Uint32Array(qe,0,8),Xe=new Float32Array(qe,32,16);function Ze(t,n,r,i){let a=Math.max(1e3,we),o=Math.max(200,Te),s=Math.max(.05,a/(287*o)),c=u===0?717.5:287/.34;Je[0]=T>>>0,Je[1]=E>>>0,Je[2]=D>>>0,Je[3]=A>>>0,Je[4]=(n?n.slotIdx:0)>>>0,Je[5]=(r?r.slotIdx:0)>>>0,Je[6]=i>>>0,Je[7]=u>>>0,Xe[0]=n?n.domainMinM[0]:0,Xe[1]=n?n.domainMinM[1]:0,Xe[2]=n?n.domainMinM[2]:0,Xe[3]=a,Xe[4]=n?n.dx:1,Xe[5]=n?n.dy:1,Xe[6]=n?n.dz:1,Xe[7]=o,Xe[8]=r?r.domainMinM[0]:0,Xe[9]=r?r.domainMinM[1]:0,Xe[10]=r?r.domainMinM[2]:0,Xe[11]=s,Xe[12]=r?r.dx:1,Xe[13]=r?r.dy:1,Xe[14]=r?r.dz:1,Xe[15]=c,e.queue.writeBuffer(pe,t*ze,qe)}function Qe(){for(let e=0;e+1<X.length;e+=1)Ze(Ve+e,X[e],X[e+1],0),Ze(He+e,X[e+1],X[e],2),Ze(Ue+e,X[e],X[e+1],1),Ze(We+e,X[e+1],X[e],3)}function $e(t,n){let r=Math.min(I,Math.max(t,R*2));if(r<=R)return!1;let i=R,a=[de,fe,z,B,V,H],o=se(`fluid-atlas-a-c${r}`,m?M*r:256),s=se(`fluid-atlas-b-c${r}`,m?M*r:256),c=se(`neutron-atlas-a-c${r}`,h?ne*r:256),l=se(`neutron-atlas-b-c${r}`,h?ne*r:256),u=se(`em-atlas-a-c${r}`,g?re*r:256),d=se(`solid-vox-atlas-c${r}`,_?F*r:256);return m&&(n.copyBufferToBuffer(de,0,o,0,M*i),n.copyBufferToBuffer(fe,0,s,0,M*i)),h&&(n.copyBufferToBuffer(z,0,c,0,ne*i),n.copyBufferToBuffer(B,0,l,0,ne*i)),g&&n.copyBufferToBuffer(V,0,u,0,re*i),_&&n.copyBufferToBuffer(H,0,d,0,F*i),de=o,fe=s,z=c,B=l,V=u,H=d,R=r,ce+=1,typeof e.queue?.onSubmittedWorkDone==`function`?e.queue.onSubmittedWorkDone().then(()=>{for(let e of a)try{e.destroy()}catch{}}).catch(()=>{ue.push(...a)}):ue.push(...a),!0}function et(e){let t=new Set(X.map(e=>e.slotIdx));for(let e=1;e<R;e+=1)if(!t.has(e))return e;if(R<I){$e(R+1,e);for(let e=1;e<R;e+=1)if(!t.has(e))return e}let n=-1;for(let e=1;e<X.length-1;e+=1)if(X[e].slotIdx!==0){n=e;break}if(n>=0){let[e]=X.splice(n,1);try{Y.setChartOccupancy(e.chartId,0)}catch{}return e.slotIdx}return-1}let tt=Math.ceil(T/4),nt=Math.ceil(E/4),rt=Math.ceil(D/4);function it({pAmbPa:n=we,tAmbK:r=Te}={}){if(le)return null;we=n,Te=r;let i=X[X.length-1],a=i.globalLevel+1,o=i.domainMaxM[0]-i.domainMinM[0],s=i.domainMaxM[1]-i.domainMinM[1],c=i.domainMaxM[2]-i.domainMinM[2],l=.5*(i.domainMinM[0]+i.domainMaxM[0]),u=.5*(i.domainMinM[2]+i.domainMaxM[2]),d=i.domainMinM[1],f=.5*(d+i.domainMaxM[1]),p=d<=1e-4?0:Math.max(0,f-s),_=p+s*2,v=[l-o,p,u-c],y=[l+o,_,u+c],b=e.createCommandEncoder({label:`${t}-spawn-L${a}`}),x=et(b);if(x<0)return null;let S=0;try{S=Y.ensureChartForScaleLevel({targetGlobalLevel:a,label:`${t}-L${a}`,originInParentUnits:v}).chartId,Y.setChartOccupancy(S,O)}catch{S=0}let C=J(x,S,a,v,y);X.push(C),_e+=1,je(),Ze(Ge,null,C,4);let w=X.length-2;Ze(Ue+w,i,C,1);let T=Ae(),E=b.beginComputePass({label:`${t}-init-restrict-L${a}`});E.setPipeline(De.initAmb),E.setBindGroup(0,T,[Ge*ze]),E.dispatchWorkgroups(tt,nt,rt);let D=(Ue+w)*ze;return m&&(E.setPipeline(De.restrictFluid),E.setBindGroup(0,T,[D]),E.dispatchWorkgroups(tt,nt,rt)),h&&(E.setPipeline(De.restrictNeutron),E.setBindGroup(0,T,[D]),E.dispatchWorkgroups(tt,nt,rt)),g&&(E.setPipeline(De.restrictEm),E.setBindGroup(0,T,[D]),E.dispatchWorkgroups(tt,nt,rt)),E.end(),m&&b.copyBufferToBuffer(de,x*M,fe,x*M,j),h&&b.copyBufferToBuffer(z,x*ne,B,x*ne,N),e.queue.submit([b.finish()]),C}function at(e,t){let n=.5*(e.domainMaxM[0]-e.domainMinM[0]),r=.5*(e.domainMaxM[1]-e.domainMinM[1]),i=.5*(e.domainMaxM[2]-e.domainMinM[2]),a=(Number(t?.[0])||0)-.5*n,o=Math.max(0,(Number(t?.[1])||0)-.5*r),s=(Number(t?.[2])||0)-.5*i,c=Math.max(0,Math.floor(T/2)),l=Math.max(0,Math.floor(E/2)),u=Math.max(0,Math.floor(D/2)),d=Math.max(0,Math.min(c,Math.round((a-e.domainMinM[0])/e.dx))),f=Math.max(0,Math.min(l,Math.round((o-e.domainMinM[1])/e.dy))),p=Math.max(0,Math.min(u,Math.round((s-e.domainMinM[2])/e.dz))),m=[e.domainMinM[0]+d*e.dx,e.domainMinM[1]+f*e.dy,e.domainMinM[2]+p*e.dz];return{minM:m,maxM:[m[0]+n,m[1]+r,m[2]+i]}}function ot(n,{pAmbPa:r=we,tAmbK:i=Te}={}){if(le)return null;we=r,Te=i;let a=X[0];if(a.globalLevel<=S-1)return null;let o=a.globalLevel-1,{minM:s,maxM:c}=at(a,n),l=e.createCommandEncoder({label:`${t}-refine-L${o}`}),u=et(l);if(u<0)return null;let d=0;try{d=Y.ensureChartForScaleLevel({targetGlobalLevel:o,label:`${t}-refine-L${o}`,originInParentUnits:s}).chartId,Y.setChartOccupancy(d,O)}catch{d=0}let f=J(u,d,o,s,c);X.unshift(f),ve+=1,je(),Ze(48,a,f,3);let p=Ae(),_=l.beginComputePass({label:`${t}-init-prolong-L${o}`}),v=48*ze;return m&&(_.setPipeline(De.prolongateFluid),_.setBindGroup(0,p,[v]),_.dispatchWorkgroups(tt,nt,rt)),h&&(_.setPipeline(De.prolongateNeutron),_.setBindGroup(0,p,[v]),_.dispatchWorkgroups(tt,nt,rt)),g&&(_.setPipeline(De.prolongateEm),_.setBindGroup(0,p,[v]),_.dispatchWorkgroups(tt,nt,rt)),_.end(),m&&l.copyBufferToBuffer(de,u*M,fe,u*M,j),h&&l.copyBufferToBuffer(z,u*ne,B,u*ne,N),e.queue.submit([l.finish()]),f}function st(){if(le||X.length<=1)return!1;let e=X[X.length-1];if(e.slotIdx===0||e.globalLevel<=S)return!1;X.pop(),ye+=1;try{Y.setChartOccupancy(e.chartId,0),Y.advanceEpochAndRetireEmptyCharts({keepRoot:!0})}catch{}return je(),!0}function ct(){if(le||X.length<=1)return!1;let n=X[0];if(n.slotIdx===0||n.globalLevel>=S)return!1;let r=X[1];Ze(32,n,r,1);let i=e.createCommandEncoder({label:`${t}-retire-L${n.globalLevel}`}),a=Ae(),o=i.beginComputePass({label:`${t}-retire-restrict`}),s=32*ze;m&&(o.setPipeline(De.restrictFluid),o.setBindGroup(0,a,[s]),o.dispatchWorkgroups(tt,nt,rt)),h&&(o.setPipeline(De.restrictNeutron),o.setBindGroup(0,a,[s]),o.dispatchWorkgroups(tt,nt,rt)),o.end(),m&&i.copyBufferToBuffer(de,r.slotIdx*M,fe,r.slotIdx*M,j),e.queue.submit([i.finish()]),X.shift(),ye+=1;try{Y.setChartOccupancy(n.chartId,0),Y.advanceEpochAndRetireEmptyCharts({keepRoot:!0})}catch{}return je(),!0}function lt(e,{includeFluid:t=!0,includeNeutron:n=!1,includeEm:r=!1,fullDomain:i=!1}={}){if(X.length<=1)return;let a=Ae(),o=i?Ue:Ve;for(let i=0;i+1<X.length;i+=1){let s=(o+i)*ze;t&&m&&(e.setPipeline(De.restrictFluid),e.setBindGroup(0,a,[s]),e.dispatchWorkgroups(tt,nt,rt)),n&&h&&(e.setPipeline(De.restrictNeutron),e.setBindGroup(0,a,[s]),e.dispatchWorkgroups(tt,nt,rt)),r&&g&&(e.setPipeline(De.restrictEm),e.setBindGroup(0,a,[s]),e.dispatchWorkgroups(tt,nt,rt))}}function ut(e,t,{includeFluid:n=!0,includeNeutron:r=!1}={}){if(X.length<=1||t<0||t+1>=X.length)return;let i=Ae(),a=(He+t)*ze;n&&m&&(e.setPipeline(De.prolongateFluid),e.setBindGroup(0,i,[a]),e.dispatchWorkgroups(tt,nt,rt)),r&&h&&(e.setPipeline(De.prolongateNeutron),e.setBindGroup(0,i,[a]),e.dispatchWorkgroups(tt,nt,rt))}function dt(e,{includeFluid:t=!0,includeNeutron:n=!1}={}){if(X.length<=1)return;let r=Ae();for(let i=X.length-2;i>=0;--i){let a=(He+i)*ze;t&&m&&(e.setPipeline(De.prolongateFluid),e.setBindGroup(0,r,[a]),e.dispatchWorkgroups(tt,nt,rt)),n&&h&&(e.setPipeline(De.prolongateNeutron),e.setBindGroup(0,r,[a]),e.dispatchWorkgroups(tt,nt,rt))}}function ft(e,t){let n=X.find(e=>e.slotIdx===0);n&&(n.domainMinM=[e[0],e[1],e[2]],n.domainMaxM=[t[0],t[1],t[2]],n.dx=Math.max(1e-4,(t[0]-e[0])/T),n.dy=Math.max(1e-4,(t[1]-e[1])/E),n.dz=Math.max(1e-4,(t[2]-e[2])/D),he=Math.min(n.dx,n.dy,n.dz),je())}function pt(e=K,t=q){if(le)return;let n=[Number(e[0])||0,Number(e[1])||0,Number(e[2])||0],r=[Number(t[0])||1,Number(t[1])||1,Number(t[2])||1];he=Math.max(1e-4,Math.min((r[0]-n[0])/T,(r[1]-n[1])/E,(r[2]-n[2])/D)),Y=ee({referenceSpacingM:he*C,rootGlobalBaseLevel:S,rootLocalMinLevel:0,rootLocalMaxLevel:0,maxActiveCharts:64,minIdleEpochsBeforeRetire:12}),Y.setChartOccupancy(0,O),X=[J(0,0,S,n,r)],_e=0,ve=0,ye=0,be=1,xe=r[0]-n[0],je()}function mt(){let e=X[0],t=X[X.length-1],n=Math.max(t.domainMaxM[0]-t.domainMinM[0],t.domainMaxM[2]-t.domainMinM[2]);return{schema:Ie,activeLevelCount:X.length,allocatedCapacity:R,maxResidentLevels:I,rootGlobalLevel:S,chartScaleM:C,chartOriginM:[...w],minGlobalLevel:e.globalLevel,maxGlobalLevel:t.globalLevel,finestDxM:Math.min(e.dx,e.dy,e.dz),coarsestDxM:Math.max(t.dx,t.dy,t.dz),finestDxSiM:Math.min(e.dx,e.dy,e.dz)*C,coarsestDxSiM:Math.max(t.dx,t.dy,t.dz)*C,outerDomainMinM:[...t.domainMinM],outerDomainMaxM:[...t.domainMaxM],outerDomainMinSiM:[w[0]+t.domainMinM[0]*C,w[1]+t.domainMinM[1]*C,w[2]+t.domainMinM[2]*C],outerDomainMaxSiM:[w[0]+t.domainMaxM[0]*C,w[1]+t.domainMaxM[1]*C,w[2]+t.domainMaxM[2]*C],outerSpanM:n,outerSpanSiM:n*C,expansionCount:_e,refinementCount:ve,retirementCount:ye,peakLevelCountSeen:be,peakOuterSpanM:xe,levels:X.map((e,t)=>({orderIdx:t,slotIdx:e.slotIdx,globalLevel:e.globalLevel,dx:e.dx,dy:e.dy,dz:e.dz,domainMinM:[...e.domainMinM],domainMaxM:[...e.domainMaxM]}))}}return je(),{schema:Ie,spatialAuthority:a.CANONICAL_SS_EPOCH,nx:T,ny:E,nz:D,cellCount:O,levelStrideCells:A,levelFluidBytes:j,levelFluidStrideBytes:M,levelNeutronBytes:N,levelNeutronStrideBytes:ne,levelEmBytes:P,levelEmStrideBytes:re,levelSolidVoxelBytes:ie,levelSolidVoxelStrideBytes:F,maxResidentLevels:I,get epoch(){return ce},get allocatedCapacity(){return R},get levels(){return X},get activeLevelCount(){return X.length},get baseLevel(){return X.find(e=>e.slotIdx===0)||X[0]},get finestLevel(){return X[0]},get coarsestLevel(){return X[X.length-1]},get expansionCount(){return _e},get refinementCount(){return ve},get retirementCount(){return ye},get atlasRuntime(){return Y},get lodController(){return ge},get scaleChartBuf(){return G},get gridHeaderBuf(){return U},get treeMetaBuf(){return W},get fluidAtlasA(){return de},get fluidAtlasB(){return fe},get neutronAtlasA(){return z},get neutronAtlasB(){return B},get emAtlasA(){return V},get solidVoxelAtlas(){return H},getLevelHeaderBinding(e){return{buffer:U,offset:e*256,size:64}},getLevelFluidBinding(e,t=0){return{buffer:t===0?de:fe,offset:e*M,size:j}},getLevelNeutronBinding(e,t=`A`){return{buffer:t===`A`?z:B,offset:e*ne,size:N}},getLevelEmBinding(e){return{buffer:V,offset:e*re,size:P}},getLevelSolidVoxelBinding(e){return{buffer:H,offset:e*F,size:ie}},writeAllLevelHeaders:Ke,writeCouplingStepParams:Qe,spawnCoarserLevel:it,spawnFinerLevel:ot,retireCoarsestLevel:st,retireFinestRefinedLevel:ct,encodeRestrictAllInPass:lt,encodeProlongatePairInPass:ut,encodeProlongateAllInPass:dt,updateBaseDomain:ft,resetToBaseLevel:pt,getSummary:mt,dispose(){if(!le){le=!0;for(let e of[de,fe,z,B,V,H,U,W,G,pe,...ue])try{e.destroy()}catch{}ue.length=0}}}}var Ze=`ulg.unified.spatial-world.v1`,Qe=`
struct DomainRemapParams {
  dims: vec4<u32>,     // xyz = nx, ny, nz, w = eos_mode
  old_min: vec4<f32>,  // xyz = old domain min (m), w = p_amb (Pa)
  old_dx: vec4<f32>,   // xyz = old dx, dy, dz (m), w = t_amb (K)
  new_min: vec4<f32>,  // xyz = new domain min (m), w = rho_amb (kg/m^3)
  new_dx: vec4<f32>,   // xyz = new dx, dy, dz (m), w = cv_amb (J/kg/K)
};

fn r_idx(ix: u32, iy: u32, iz: u32, dims: vec3<u32>) -> u32 {
  return (iz * dims.y + iy) * dims.x + ix;
}
`,$e=`
${S}
${Qe}
@group(0) @binding(0) var<uniform> rp: DomainRemapParams;
@group(0) @binding(1) var<storage, read> fluid_in: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read_write> fluid_out: array<UnifiedFluidCell>;

@compute @workgroup_size(4, 4, 4)
fn remap_fluid_domain(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dims = rp.dims.xyz;
  if (gid.x >= dims.x || gid.y >= dims.y || gid.z >= dims.z) { return; }
  let dst_idx = r_idx(gid.x, gid.y, gid.z, dims);

  let n0 = rp.new_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * rp.new_dx.xyz;
  let n1 = n0 + rp.new_dx.xyz;
  let inv_new_d = vec3<f32>(1.0) / max(rp.new_dx.xyz, vec3<f32>(1.0e-5));
  let inv_old_d = vec3<f32>(1.0) / max(rp.old_dx.xyz, vec3<f32>(1.0e-5));

  let ox_lo = max(0i, i32(floor((n0.x - rp.old_min.x) * inv_old_d.x)));
  let ox_hi = min(i32(dims.x) - 1i, i32(floor((n1.x - rp.old_min.x) * inv_old_d.x)));
  let oy_lo = max(0i, i32(floor((n0.y - rp.old_min.y) * inv_old_d.y)));
  let oy_hi = min(i32(dims.y) - 1i, i32(floor((n1.y - rp.old_min.y) * inv_old_d.y)));
  let oz_lo = max(0i, i32(floor((n0.z - rp.old_min.z) * inv_old_d.z)));
  let oz_hi = min(i32(dims.z) - 1i, i32(floor((n1.z - rp.old_min.z) * inv_old_d.z)));

  var sum_c0 = vec4<f32>(0.0);
  var sum_c1 = vec4<f32>(0.0);
  var sum_aux_xyw = vec3<f32>(0.0);
  var sum_prim_z = 0.0;
  var max_peak_p = rp.old_min.w;
  var w_sum = 0.0;

  if (ox_lo <= ox_hi && oy_lo <= oy_hi && oz_lo <= oz_hi) {
    let cx_end = min(ox_hi, ox_lo + 7i);
    let cy_end = min(oy_hi, oy_lo + 7i);
    let cz_end = min(oz_hi, oz_lo + 7i);
    for (var oz = oz_lo; oz <= cz_end; oz = oz + 1i) {
      let o_z0 = rp.old_min.z + f32(oz) * rp.old_dx.z;
      let wz = max(0.0, min(n1.z, o_z0 + rp.old_dx.z) - max(n0.z, o_z0)) * inv_new_d.z;
      if (wz <= 0.0) { continue; }
      for (var oy = oy_lo; oy <= cy_end; oy = oy + 1i) {
        let o_y0 = rp.old_min.y + f32(oy) * rp.old_dx.y;
        let wy = max(0.0, min(n1.y, o_y0 + rp.old_dx.y) - max(n0.y, o_y0)) * inv_new_d.y;
        if (wy <= 0.0) { continue; }
        let wyz = wy * wz;
        for (var ox = ox_lo; ox <= cx_end; ox = ox + 1i) {
          let o_x0 = rp.old_min.x + f32(ox) * rp.old_dx.x;
          let wx = max(0.0, min(n1.x, o_x0 + rp.old_dx.x) - max(n0.x, o_x0)) * inv_new_d.x;
          if (wx <= 0.0) { continue; }
          let w = wx * wyz;
          let src = fluid_in[r_idx(u32(ox), u32(oy), u32(oz), dims)];
          sum_c0 = sum_c0 + w * src.cons0;
          sum_c1 = sum_c1 + w * src.cons1;
          sum_aux_xyw = sum_aux_xyw + w * vec3<f32>(src.aux.x, src.aux.y, src.aux.w);
          sum_prim_z = sum_prim_z + w * src.prim.z;
          max_peak_p = max(max_peak_p, max(src.prim.x, src.aux.z));
          w_sum = w_sum + w;
        }
      }
    }
  }

  let p_amb = rp.old_min.w;
  let t_amb = max(200.0, rp.old_dx.w);
  let rho_amb = max(0.05, rp.new_min.w);
  let cv_amb = max(200.0, rp.new_dx.w);
  let e_amb = rho_amb * cv_amb * t_amb;
  let w_amb = clamp(1.0 - w_sum, 0.0, 1.0);
  let next_c0 = sum_c0 + w_amb * vec4<f32>(rho_amb, 0.0, 0.0, 0.0);
  let next_c1 = sum_c1 + w_amb * vec4<f32>(e_amb, 0.0, rho_amb, 0.0);
  let rho_n = max(0.05, next_c0.x);
  let ke_n = 0.5 * dot(next_c0.yzw, next_c0.yzw) / rho_n;
  let e_int_n = max(2.0e4 * rho_n, next_c1.x - ke_n);
  let t_n = clamp(e_int_n / max(1.0, rho_n * cv_amb), 200.0, 50000.0);
  let p_n = clamp(rho_n * 287.0 * t_n, 1.0e3, 2.5e8);
  let z_n = clamp(sum_prim_z + w_amb, 0.0, 1.0);

  var out_cell: UnifiedFluidCell;
  out_cell.cons0 = next_c0;
  out_cell.cons1 = next_c1;
  out_cell.prim = vec4<f32>(p_n, t_n, z_n, 1.0);
  out_cell.aux = vec4<f32>(sum_aux_xyw.x, sum_aux_xyw.y, max(p_n, max_peak_p), sum_aux_xyw.z);
  fluid_out[dst_idx] = out_cell;
}
`,et=`
${b}
${Qe}
@group(0) @binding(0) var<uniform> rp_n: DomainRemapParams;
@group(0) @binding(1) var<storage, read> nuc_in: array<UnifiedNeutronCell>;
@group(0) @binding(2) var<storage, read_write> nuc_out: array<UnifiedNeutronCell>;

@compute @workgroup_size(4, 4, 4)
fn remap_neutron_domain(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dims = rp_n.dims.xyz;
  if (gid.x >= dims.x || gid.y >= dims.y || gid.z >= dims.z) { return; }
  let dst_idx = r_idx(gid.x, gid.y, gid.z, dims);

  let n0 = rp_n.new_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * rp_n.new_dx.xyz;
  let n1 = n0 + rp_n.new_dx.xyz;
  let inv_new_d = vec3<f32>(1.0) / max(rp_n.new_dx.xyz, vec3<f32>(1.0e-5));
  let inv_old_d = vec3<f32>(1.0) / max(rp_n.old_dx.xyz, vec3<f32>(1.0e-5));

  let ox_lo = max(0i, i32(floor((n0.x - rp_n.old_min.x) * inv_old_d.x)));
  let ox_hi = min(i32(dims.x) - 1i, i32(floor((n1.x - rp_n.old_min.x) * inv_old_d.x)));
  let oy_lo = max(0i, i32(floor((n0.y - rp_n.old_min.y) * inv_old_d.y)));
  let oy_hi = min(i32(dims.y) - 1i, i32(floor((n1.y - rp_n.old_min.y) * inv_old_d.y)));
  let oz_lo = max(0i, i32(floor((n0.z - rp_n.old_min.z) * inv_old_d.z)));
  let oz_hi = min(i32(dims.z) - 1i, i32(floor((n1.z - rp_n.old_min.z) * inv_old_d.z)));

  var phi_p = vec4<f32>(0.0);
  var prec0 = vec4<f32>(0.0);
  var prec1 = vec4<f32>(0.0);
  var comp = vec4<f32>(0.0);

  if (ox_lo <= ox_hi && oy_lo <= oy_hi && oz_lo <= oz_hi) {
    let cx_end = min(ox_hi, ox_lo + 7i);
    let cy_end = min(oy_hi, oy_lo + 7i);
    let cz_end = min(oz_hi, oz_lo + 7i);
    for (var oz = oz_lo; oz <= cz_end; oz = oz + 1i) {
      let o_z0 = rp_n.old_min.z + f32(oz) * rp_n.old_dx.z;
      let wz = max(0.0, min(n1.z, o_z0 + rp_n.old_dx.z) - max(n0.z, o_z0)) * inv_new_d.z;
      if (wz <= 0.0) { continue; }
      for (var oy = oy_lo; oy <= cy_end; oy = oy + 1i) {
        let o_y0 = rp_n.old_min.y + f32(oy) * rp_n.old_dx.y;
        let wy = max(0.0, min(n1.y, o_y0 + rp_n.old_dx.y) - max(n0.y, o_y0)) * inv_new_d.y;
        if (wy <= 0.0) { continue; }
        let wyz = wy * wz;
        for (var ox = ox_lo; ox <= cx_end; ox = ox + 1i) {
          let o_x0 = rp_n.old_min.x + f32(ox) * rp_n.old_dx.x;
          let wx = max(0.0, min(n1.x, o_x0 + rp_n.old_dx.x) - max(n0.x, o_x0)) * inv_new_d.x;
          if (wx <= 0.0) { continue; }
          let w = wx * wyz;
          let src = nuc_in[r_idx(u32(ox), u32(oy), u32(oz), dims)];
          phi_p = phi_p + w * src.phi_p;
          prec0 = prec0 + w * src.prec0;
          prec1 = prec1 + w * src.prec1;
          comp = comp + w * src.comp;
        }
      }
    }
  }
  var out_n: UnifiedNeutronCell;
  out_n.phi_p = phi_p;
  out_n.prec0 = prec0;
  out_n.prec1 = prec1;
  out_n.comp = comp;
  nuc_out[dst_idx] = out_n;
}
`,tt=`
${x}
${Qe}
@group(0) @binding(0) var<uniform> rp_e: DomainRemapParams;
@group(0) @binding(1) var<storage, read> em_in: array<UnifiedEmCell>;
@group(0) @binding(2) var<storage, read_write> em_out: array<UnifiedEmCell>;

@compute @workgroup_size(4, 4, 4)
fn remap_em_domain(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dims = rp_e.dims.xyz;
  if (gid.x >= dims.x || gid.y >= dims.y || gid.z >= dims.z) { return; }
  let dst_idx = r_idx(gid.x, gid.y, gid.z, dims);

  let n0 = rp_e.new_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * rp_e.new_dx.xyz;
  let n1 = n0 + rp_e.new_dx.xyz;
  let inv_new_d = vec3<f32>(1.0) / max(rp_e.new_dx.xyz, vec3<f32>(1.0e-5));
  let inv_old_d = vec3<f32>(1.0) / max(rp_e.old_dx.xyz, vec3<f32>(1.0e-5));

  let ox_lo = max(0i, i32(floor((n0.x - rp_e.old_min.x) * inv_old_d.x)));
  let ox_hi = min(i32(dims.x) - 1i, i32(floor((n1.x - rp_e.old_min.x) * inv_old_d.x)));
  let oy_lo = max(0i, i32(floor((n0.y - rp_e.old_min.y) * inv_old_d.y)));
  let oy_hi = min(i32(dims.y) - 1i, i32(floor((n1.y - rp_e.old_min.y) * inv_old_d.y)));
  let oz_lo = max(0i, i32(floor((n0.z - rp_e.old_min.z) * inv_old_d.z)));
  let oz_hi = min(i32(dims.z) - 1i, i32(floor((n1.z - rp_e.old_min.z) * inv_old_d.z)));

  var b_psi = vec4<f32>(0.0);
  var j_eta = vec4<f32>(0.0);
  var te_ti = vec4<f32>(0.0);

  if (ox_lo <= ox_hi && oy_lo <= oy_hi && oz_lo <= oz_hi) {
    let cx_end = min(ox_hi, ox_lo + 7i);
    let cy_end = min(oy_hi, oy_lo + 7i);
    let cz_end = min(oz_hi, oz_lo + 7i);
    for (var oz = oz_lo; oz <= cz_end; oz = oz + 1i) {
      let o_z0 = rp_e.old_min.z + f32(oz) * rp_e.old_dx.z;
      let wz = max(0.0, min(n1.z, o_z0 + rp_e.old_dx.z) - max(n0.z, o_z0)) * inv_new_d.z;
      if (wz <= 0.0) { continue; }
      for (var oy = oy_lo; oy <= cy_end; oy = oy + 1i) {
        let o_y0 = rp_e.old_min.y + f32(oy) * rp_e.old_dx.y;
        let wy = max(0.0, min(n1.y, o_y0 + rp_e.old_dx.y) - max(n0.y, o_y0)) * inv_new_d.y;
        if (wy <= 0.0) { continue; }
        let wyz = wy * wz;
        for (var ox = ox_lo; ox <= cx_end; ox = ox + 1i) {
          let o_x0 = rp_e.old_min.x + f32(ox) * rp_e.old_dx.x;
          let wx = max(0.0, min(n1.x, o_x0 + rp_e.old_dx.x) - max(n0.x, o_x0)) * inv_new_d.x;
          if (wx <= 0.0) { continue; }
          let w = wx * wyz;
          let src = em_in[r_idx(u32(ox), u32(oy), u32(oz), dims)];
          b_psi = b_psi + w * src.b_psi;
          j_eta = j_eta + w * src.j_eta;
          te_ti = te_ti + w * src.te_ti;
        }
      }
    }
  }
  var out_e: UnifiedEmCell;
  out_e.b_psi = b_psi;
  out_e.j_eta = j_eta;
  out_e.te_ti = te_ti;
  em_out[dst_idx] = out_e;
}
`,nt=new WeakMap;function rt(e){let t=nt.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-remap-fluid-wgsl`,code:$e}),r=e.createShaderModule({label:`ulg-remap-neutron-wgsl`,code:et}),i=e.createShaderModule({label:`ulg-remap-em-wgsl`,code:tt}),a=e.createBindGroupLayout({label:`ulg-spatial-domain-remap-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),o=e.createPipelineLayout({bindGroupLayouts:[a]});return t={bgl:a,fluidPipe:e.createComputePipeline({label:`ulg-remap-fluid`,layout:o,compute:{module:n,entryPoint:`remap_fluid_domain`}}),nucPipe:e.createComputePipeline({label:`ulg-remap-neutron`,layout:o,compute:{module:r,entryPoint:`remap_neutron_domain`}}),emPipe:e.createComputePipeline({label:`ulg-remap-em`,layout:o,compute:{module:i,entryPoint:`remap_em_domain`}})},nt.set(e,t),t}function it(r,{label:i=`ulg-unified-world`,gridDims:o=[24,16,16],domainMinM:s=[-3,0,-2],domainMaxM:c=[3,4,2],eosMode:u=0,ambientPressurePa:d=101325,ambientTempK:f=300,gravityY:p=-9.81,enableFluid:m=!1,enableSolid:_=!1,enableEm:v=!1,enableNeutrons:y=!1,enableBeam:b=!1,enableMpm:x=!1,enableFftN:S=0,solidNodesInit:C=null,solidElemsInit:w=null,fluidCellsInit:T=null,emCellsInit:E=null,neutronCellsInit:D=null,beamParticlesInit:O=null,mpmParticlesInit:A=null,mpmMetaInit:M=null,mpmGeomInit:N=null,mpmBondsInit:ee=null,mpmBondCount:te=null,mpmCapacity:ne=0,mpmGridDims:P=null,mpmMeltGridDims:re=null,mpmDomainMinM:ie=null,mpmDomainMaxM:F=null,customMaterialPacked:ae=null,customMaterialBank:oe=null,enableSolidVoxels:I=!1,enableSchroederFieldTree:L=!1,maxSchroederTreeLevels:se=16,globalBaseLevel:R=0,chartScaleM:ce=1,timeScaleS:le=1,chartOriginM:ue=[0,0,0],solidBodyCount:de=0,tracerCount:fe=0}={}){if(!r||typeof r.createBuffer!=`function`)throw TypeError(`createSpatialWorldGpu requires a live WebGPU GPUDevice`);let z=Math.max(2,Math.trunc(Number(o[0])||16)),B=Math.max(2,Math.trunc(Number(o[1])||16)),V=Math.max(2,Math.trunc(Number(o[2])||16)),H=z*B*V,U=[Number(s[0])||0,Number(s[1])||0,Number(s[2])||0],W=[Number(c[0])||1,Number(c[1])||1,Number(c[2])||1],G=Math.max(1e-4,(W[0]-U[0])/z),pe=Math.max(1e-4,(W[1]-U[1])/B),me=Math.max(1e-4,(W[2]-U[2])/V),K=Number(r.limits?.maxStorageBufferBindingSize)||128*1024*1024,q=(e,t,n=0)=>{let a=Math.min(K,Math.max(64,Math.ceil(t/16)*16));return r.createBuffer({label:`${i}-${e}`,size:a,usage:k.STORAGE|k.COPY_DST|k.COPY_SRC|n})},J=ae?null:j(),he=oe||J,Y=ae||J.packed,ge=q(`materials`,Y.byteLength);r.queue.writeBuffer(ge,0,Y);let X=Pe(),_e=q(`eshkol-closures`,X.packed.data.byteLength);r.queue.writeBuffer(_e,0,X.packed.data);let ve=Math.max(-64,Math.min(96,Math.trunc(Number(R)||0))),ye=Number.isFinite(Number(ce))&&Number(ce)>0?Number(ce):1,be=Number.isFinite(Number(le))&&Number(le)>0?Number(le):1,xe=Number.isFinite(Number(p))?Number(p):-9.81,Se=[Number(ue?.[0])||0,Number(ue?.[1])||0,Number(ue?.[2])||0],Ce=Math.max(1e-4,Math.min(G,pe,me)),we=e({chartId:0,globalBaseLevel:ve,localMinLevel:-2,localMaxLevel:4,referenceSpacingM:Ce*ye,localBaseSpacingM:Ce*ye,originInParentUnits:[Se[0]+U[0]*ye,Se[1]+U[1]*ye,Se[2]+U[2]*ye],label:`${i}-ss-chart`}),Te=n(t({referenceSpacingM:Ce*ye,charts:[we]})),Ee=q(`ss-scale-chart`,Te.byteLength);r.queue.writeBuffer(Ee,0,Te);let De=[],Oe=!!(m||T),ke=!!(v||E),Ae=!!(y||D),je=!!I,Z=L?Xe(r,{label:`${i}-ss-tree`,gridDims:[z,B,V],domainMinM:U,domainMaxM:W,rootGlobalLevel:ve,chartScaleM:ye,chartOriginM:Se,eosMode:u,ambientPressurePa:d,ambientTempK:f,gravityY:p,hasFluid:Oe,hasNeutrons:Ae,hasEm:ke,hasSolidVoxels:je,fluidCellsInit:T,emCellsInit:E,neutronCellsInit:D,maxResidentLevels:se}):null,Me=Z?null:r.createBuffer({label:`${i}-grid-header`,size:64,usage:k.UNIFORM|k.COPY_DST}),Ne=new ArrayBuffer(64),Fe=(e,t,n={})=>{if(Z){Z.writeAllLevelHeaders(e,t,{gravityY:xe,...n});return}let i=new Uint32Array(Ne,0,4),a=new Float32Array(Ne,16,12);i[0]=z,i[1]=B,i[2]=V,i[3]=H,a[0]=U[0],a[1]=U[1],a[2]=U[2],a[3]=Math.max(1e-9,Number(e)||.001),a[4]=G,a[5]=pe,a[6]=me,a[7]=Number.isFinite(n.gravityY)?n.gravityY:xe,a[8]=Number.isFinite(n.eosMode)?n.eosMode:u,a[9]=Number.isFinite(n.ambientPressurePa)?n.ambientPressurePa:d,a[10]=Number.isFinite(n.ambientTempK)?n.ambientTempK:f,a[11]=Number(t)||0,r.queue.writeBuffer(Me,0,Ne)};Fe(.001,0);let Q=Oe?H*64:64,Ie=Z?null:q(`fluid-a`,Q),Le=Z?null:q(`fluid-b`,Q),Re=q(`fsi-cell-coupling`,Oe?H*16:64);!Z&&T&&(r.queue.writeBuffer(Ie,0,T),r.queue.writeBuffer(Le,0,T));let ze=C?Math.floor(C.byteLength/64):0,Be=w?Math.floor(w.byteLength/80):0,Ve=!!(_||ze>0&&Be>0),He=q(`solid-nodes`,Math.max(64,ze*64),k.VERTEX),Ue=q(`solid-elems`,Math.max(80,Be*80)),We=q(`solid-adj-elems`,Math.max(16,Be*16));if(C&&ze>0&&r.queue.writeBuffer(He,0,C),w&&Be>0){r.queue.writeBuffer(Ue,0,w);let e=w instanceof ArrayBuffer?new Uint32Array(w):new Uint32Array(w.buffer,w.byteOffset,Math.floor(w.byteLength/4)),t=new Map;for(let n=0;n<Be;n+=1){let r=n*20,i=e[r+0],a=e[r+1],o=e[r+2],s=[[i,a],[a,o],[o,i]];for(let e=0;e<3;e+=1){let r=s[e][0],i=s[e][1],a=r<i?`${r}:${i}`:`${i}:${r}`,o=t.get(a);o||(o=[],t.set(a,o)),o.push(n)}}let n=new Uint32Array(Math.max(1,Be)*4);n.fill(4294967295);for(let r=0;r<Be;r+=1){let i=r*20,a=e[i+0],o=e[i+1],s=e[i+2],c=[[a,o],[o,s],[s,a]];for(let e=0;e<3;e+=1){let i=c[e][0],a=c[e][1],o=i<a?`${i}:${a}`:`${a}:${i}`,s=t.get(o);if(s){for(let t=0;t<s.length;t+=1)if(s[t]!==r){n[r*4+e]=s[t]>>>0;break}}}n[r*4+3]=0}r.queue.writeBuffer(We,0,n)}let Ge=ke?H*48:48,Ke=Z?null:q(`em-a`,Ge),qe=q(`em-b`,Ge);!Z&&E&&(r.queue.writeBuffer(Ke,0,E),r.queue.writeBuffer(qe,0,E));let Je=Ae?H*64:64,Ye=Z?null:q(`neutrons-a`,Je),Qe=Z?null:q(`neutrons-b`,Je);!Z&&D&&(r.queue.writeBuffer(Ye,0,D),r.queue.writeBuffer(Qe,0,D));let $e=O?Math.floor(O.byteLength/48):0,et=!!(b||$e>0),tt=q(`beam-6d`,Math.max(48,$e*48));O&&$e>0&&r.queue.writeBuffer(tt,0,O);let nt=Math.max(0,Math.trunc(Number(fe)||0)),it=q(`tracers`,Math.max(32,nt*32)),at=Math.max(1,Math.floor(K/128)),ot=A?Math.floor(A.byteLength/128):0,st=Math.min(at,Math.max(ot,Math.max(0,Math.trunc(Number(ne)||0)))),ct=Math.min(st,ot),lt=!!((x||ct>0)&&st>0),ut=Math.max(4,Math.trunc(Number(P?.[0])||Math.max(12,z))),dt=Math.max(4,Math.trunc(Number(P?.[1])||Math.max(12,B))),ft=Math.max(4,Math.trunc(Number(P?.[2])||Math.max(12,V))),pt=ut*dt*ft;if(lt&&pt*32>K)throw RangeError(`SpatialWorld MPM grid (${ut}x${dt}x${ft}) exceeds maxStorageBufferBindingSize (${K})`);let mt=[Number.isFinite(ie?.[0])?ie[0]:U[0],Number.isFinite(ie?.[1])?ie[1]:U[1],Number.isFinite(ie?.[2])?ie[2]:U[2]],ht=[Number.isFinite(F?.[0])?F[0]:W[0],Number.isFinite(F?.[1])?F[1]:W[1],Number.isFinite(F?.[2])?F[2]:W[2]],gt=[...mt],_t=[...ht],vt=Math.max(.001,(_t[0]-gt[0])/Math.max(1,ut-1)),yt=Math.max(.001,(_t[1]-gt[1])/Math.max(1,dt-1)),bt=Math.max(.001,(_t[2]-gt[2])/Math.max(1,ft-1)),xt=Math.max(8,Math.min(48,Math.trunc(Number(re?.[0])||48))),St=Math.max(8,Math.min(48,Math.trunc(Number(re?.[1])||48))),Ct=Math.max(8,Math.min(48,Math.trunc(Number(re?.[2])||48))),wt=xt*St*Ct,Tt=Math.max(.001,(_t[0]-gt[0])/xt),Et=Math.max(.001,(_t[1]-gt[1])/St),Dt=Math.max(.001,(_t[2]-gt[2])/Ct);function Ot(e,t){if(!Array.isArray(e)||!Array.isArray(t)||e.length<3||t.length<3)return!1;let n=Number(e[0]),r=Number(e[1]),i=Number(e[2]),a=Number(t[0]),o=Number(t[1]),s=Number(t[2]);return![n,r,i,a,o,s].every(Number.isFinite)||a-n<.25||o-r<.25||s-i<.25?!1:(gt[0]=n,gt[1]=r,gt[2]=i,_t[0]=a,_t[1]=o,_t[2]=s,vt=Math.max(.001,(_t[0]-gt[0])/Math.max(1,ut-1)),yt=Math.max(.001,(_t[1]-gt[1])/Math.max(1,dt-1)),bt=Math.max(.001,(_t[2]-gt[2])/Math.max(1,ft-1)),Tt=Math.max(.001,(_t[0]-gt[0])/xt),Et=Math.max(.001,(_t[1]-gt[1])/St),Dt=Math.max(.001,(_t[2]-gt[2])/Ct),!0)}function kt(){return Ot(mt,ht)}let At=te!=null&&Number.isFinite(Number(te))?Math.max(0,Math.trunc(Number(te))):ee?Math.floor(ee.byteLength/32):0,jt=Math.max(1,Math.floor(K/32)),$=lt?Math.min(jt,Math.max(0,At)):0,Mt=q(`mpm-particles`,lt?st*128:128),Nt=q(`mpm-meta`,lt?st*16:16),Pt=q(`mpm-geom`,lt?st*32:32),Ft=q(`mpm-bonds`,$>0?$*32:32),It=q(`mpm-xpbd-accum`,lt?st*32:32),Lt=q(`mpm-melt-field`,lt?wt*16:16),Rt=q(`mpm-grid`,lt?pt*32:32),zt=q(`mpm-header`,16),Bt=q(`mpm-spawn-state`,Math.max(16,Math.max(1,Be)*4));if(lt){let e=new Uint32Array([ct>>>0,st>>>0,0,0]);if(r.queue.writeBuffer(zt,0,e),A&&ct>0){let e=Math.min(A.byteLength,ct*128),t=ArrayBuffer.isView(A)?new Uint8Array(A.buffer,A.byteOffset,e):new Uint8Array(A,0,e);r.queue.writeBuffer(Mt,0,t)}if(M&&ct>0){let e=Math.min(M.byteLength,ct*16),t=ArrayBuffer.isView(M)?new Uint8Array(M.buffer,M.byteOffset,e):new Uint8Array(M,0,e);r.queue.writeBuffer(Nt,0,t)}if(N&&ct>0){let e=Math.min(N.byteLength,ct*32),t=ArrayBuffer.isView(N)?new Uint8Array(N.buffer,N.byteOffset,e):new Uint8Array(N,0,e);r.queue.writeBuffer(Pt,0,t)}else if(A&&ct>0){let e=A instanceof Float32Array?A:new Float32Array(ArrayBuffer.isView(A)?A.buffer:A,ArrayBuffer.isView(A)?A.byteOffset:0,ct*32),t=new Float32Array(ct*8);for(let n=0;n<ct;n+=1){let r=Math.max(1e-7,e[n*32+7]||1e-4),i=Math.max(.015,.5*Math.cbrt(r)),a=n*8;t[a+0]=i,t[a+1]=i,t[a+2]=i,t[a+3]=0,t[a+4]=1,t[a+5]=0,t[a+6]=0,t[a+7]=0}r.queue.writeBuffer(Pt,0,t)}if(ee&&$>0){let e=Math.min(ee.byteLength,$*32),t=ArrayBuffer.isView(ee)?new Uint8Array(ee.buffer,ee.byteOffset,e):new Uint8Array(ee,0,e);r.queue.writeBuffer(Ft,0,t)}}let Vt=Math.max(0,Math.trunc(Number(de)||0)),Ht=Z?null:q(`solid-voxels`,je?H*128:128),Ut=q(`body-wrenches`,Math.max(1,Vt)*32),Wt=q(`em-potentials`,ke&&je?H*16:64),Gt=r.createBuffer({label:`${i}-plasma-exhaust`,size:16,usage:k.UNIFORM|k.COPY_DST});r.queue.writeBuffer(Gt,0,new Float32Array(4));let Kt=S&&!(S&S-1)&&S>=4?l(r,S,{label:`${i}-fft3d`}):null,qt=0,Jt=0,Yt=0,Xt=0,Zt=0,Qt=!1,$t=[ge,_e,Ee,Me,Ie,Le,Re,He,Ue,We,Ke,qe,Ye,Qe,tt,it,Mt,Nt,Pt,Ft,It,Lt,Rt,zt,Bt,Ht,Ut,Wt,Gt].filter(Boolean),en=()=>Z?Z.fluidAtlasA:Ie,tn=()=>Z?Z.fluidAtlasB:Le,nn=()=>Z?Z.neutronAtlasA:Ye,rn=()=>Z?Z.neutronAtlasB:Qe,an=()=>Z?Z.emAtlasA:Ke,on=()=>Z?Z.solidVoxelAtlas:Ht;function sn(e={}){let t=h(r,{label:`${i}-${e.label||`dir`}`,chart:we,domainMinM:e.domainMinM||U,domainMaxM:e.domainMaxM||W,cellSizeM:e.cellSizeM||Ce,...e});return De.push(t),t}let cn=r.createBuffer({label:`${i}-remap-params`,size:80,usage:k.UNIFORM|k.COPY_DST}),ln=new ArrayBuffer(80),un=null,dn=-1,fn=null,pn=null,mn=null,hn=null;function gn(){let e=Z?Z.epoch:0;if(un&&dn===e)return un;un||=rt(r);let t=(e,t,n)=>r.createBindGroup({layout:un.bgl,entries:[{binding:0,resource:{buffer:cn}},{binding:1,resource:{buffer:e,offset:0,size:n}},{binding:2,resource:{buffer:t,offset:0,size:n}}]});return Oe&&(fn=t(en(),tn(),Q),pn=t(tn(),en(),Q)),Ae&&(mn=t(nn(),rn(),Je)),ke&&(hn=t(an(),qe,Ge)),dn=e,un}function _n(a,o,{encoder:s=null,remapFields:c=!0,pAmbPa:l=d,tAmbK:p=f}={}){if(Qt||!Array.isArray(a)||!Array.isArray(o))return!1;let m=[U[0],U[1],U[2]],h=[G,pe,me],g=Number.isFinite(Number(a[0]))?Number(a[0]):U[0],_=Number.isFinite(Number(a[1]))?Number(a[1]):U[1],v=Number.isFinite(Number(a[2]))?Number(a[2]):U[2],y=Number.isFinite(Number(o[0]))?Math.max(g+.5,Number(o[0])):g+z*G,b=Number.isFinite(Number(o[1]))?Math.max(_+.5,Number(o[1])):_+B*pe,x=Number.isFinite(Number(o[2]))?Math.max(v+.5,Number(o[2])):v+V*me,S=Math.max(1e-4,(y-g)/z),C=Math.max(1e-4,(b-_)/B),w=Math.max(1e-4,(x-v)/V);if(c&&(Oe||Ae||ke)){let e=gn(),t=Math.max(1e3,Number(l)||d),n=Math.max(200,Number(p)||f),a=Math.max(.05,t/(287*n)),o=u===0?717.5:287/.34,c=new Uint32Array(ln,0,4),y=new Float32Array(ln,16,16);c[0]=z>>>0,c[1]=B>>>0,c[2]=V>>>0,c[3]=u>>>0,y[0]=m[0],y[1]=m[1],y[2]=m[2],y[3]=t,y[4]=h[0],y[5]=h[1],y[6]=h[2],y[7]=n,y[8]=g,y[9]=_,y[10]=v,y[11]=a,y[12]=S,y[13]=C,y[14]=w,y[15]=o,r.queue.writeBuffer(cn,0,ln);let b=!s,x=s||r.createCommandEncoder({label:`${i}-adapt-domain`}),T=Math.ceil(z/4),E=Math.ceil(B/4),D=Math.ceil(V/4),O=x.beginComputePass({label:`${i}-remap-eulerian`});if(Oe&&(O.setPipeline(e.fluidPipe),O.setBindGroup(0,qt===0?fn:pn),O.dispatchWorkgroups(T,E,D)),Ae&&(O.setPipeline(e.nucPipe),O.setBindGroup(0,mn),O.dispatchWorkgroups(T,E,D)),ke&&(O.setPipeline(e.emPipe),O.setBindGroup(0,hn),O.dispatchWorkgroups(T,E,D)),O.end(),Oe){qt=1-qt;let e=qt===0?en():tn(),t=qt===0?tn():en();x.copyBufferToBuffer(e,0,t,0,Q),Z&&(qt=0)}Ae&&(x.copyBufferToBuffer(rn(),0,nn(),0,Je),Yt=0),ke&&(x.copyBufferToBuffer(qe,0,an(),0,Ge),Jt=0),b&&r.queue.submit([x.finish()])}U[0]=g,U[1]=_,U[2]=v,W[0]=y,W[1]=b,W[2]=x,G=S,pe=C,me=w,Ce=Math.max(1e-4,Math.min(G,pe,me)),we=e({chartId:0,globalBaseLevel:ve,localMinLevel:-2,localMaxLevel:4,referenceSpacingM:Ce*ye,localBaseSpacingM:Ce*ye,originInParentUnits:[Se[0]+U[0]*ye,Se[1]+U[1]*ye,Se[2]+U[2]*ye],label:`${i}-ss-chart`});let T=t({referenceSpacingM:Ce*ye,charts:[we]});return r.queue.writeBuffer(Ee,0,n(T)),Z?Z.updateBaseDomain(U,W):Fe(.001,Xt),!0}function vn(e,t,n={}){return _n(e,t,{remapFields:!1,...n})}return{schema:Ze,abiSchema:g,spatialAuthority:a.CANONICAL_SS_EPOCH,get scaleChart(){return we},get scaleChartBuf(){return Z?Z.scaleChartBuf:Ee},get schroederFieldTree(){return Z},get hasSchroederFieldTree(){return!!Z},get treeEpoch(){return Z?Z.epoch:0},createSpatialDirectory:sn,recenterGridOrigin:vn,adaptGridDomain:_n,adaptMpmDomain:Ot,resetMpmDomain:kt,derivedViews:Object.freeze({eulerianLeafGrid:`active-grid-leaf-tile`,mpmMechanicsField:`mpm-bspline-field`,spatialDirectoryAbi:`peercompute.ulg.schroeder-spatial-epoch.v1`}),device:r,label:i,grid:Object.freeze({nx:z,ny:B,nz:V,cellCount:H,get domainMinM(){return U},get domainMaxM(){return W},get dx(){return G},get dy(){return pe},get dz(){return me},get cellVolumeM3(){return G*pe*me}}),eosMode:u,ambientPressurePa:d,ambientTempK:f,chartScaleM:ye,timeScaleS:be,get gravityY(){return xe},setGravityY(e){Number.isFinite(Number(e))&&(xe=Number(e),Fe(.001,Xt,{gravityY:xe}))},materialBank:he,eshkolClosureBank:X,hasFluid:Oe,hasSolid:Ve,hasEm:ke,hasNeutrons:Ae,hasBeam:et,hasMpm:lt,hasSolidVoxels:je,solidBodyCount:Vt,solidNodeCount:ze,solidElemCount:Be,beamParticleCount:$e,mpmInitCount:ct,mpmCapacity:lt?st:0,mpmBondCount:$,mpmGrid:Object.freeze({nx:ut,ny:dt,nz:ft,nodeCount:pt,get domainMinM(){return gt},get domainMaxM(){return _t},get dx(){return vt},get dy(){return yt},get dz(){return bt}}),mpmMeltGrid:Object.freeze({nx:xt,ny:St,nz:Ct,voxelCount:wt,get domainMinM(){return gt},get domainMaxM(){return _t},get dx(){return Tt},get dy(){return Et},get dz(){return Dt}}),tracerCount:nt,fftWorkspace:Kt,get materialBuf(){return ge},get eshkolTableBuf(){return _e},get gridHeaderBuf(){return Z?Z.gridHeaderBuf:Me},get fluidReadBuf(){return qt===0?en():tn()},get fluidWriteBuf(){return qt===0?tn():en()},get fluidBufA(){return en()},get fluidBufB(){return tn()},get fluidPing(){return qt},swapFluidBuffers(){qt=1-qt},get fsiCellCouplingBuf(){return Re},get solidNodesBuf(){return He},get solidElemsBuf(){return Ue},get solidAdjElemsBuf(){return We},get emReadBuf(){return Jt===0?an():qe},get emWriteBuf(){return Jt===0?qe:an()},get emBufA(){return an()},get emBufB(){return qe},get emPing(){return Jt},swapEmBuffers(){Jt=1-Jt},get neutronReadBuf(){return Yt===0?nn():rn()},get neutronWriteBuf(){return Yt===0?rn():nn()},get neutronBufA(){return nn()},get neutronBufB(){return rn()},get neutronPing(){return Yt},swapNeutronBuffers(){Yt=1-Yt},get beamBuf(){return tt},get tracerBuf(){return it},get mpmParticlesBuf(){return Mt},get mpmMetaBuf(){return Nt},get mpmGeomBuf(){return Pt},get mpmBondsBuf(){return Ft},get mpmXpbdAccumBuf(){return It},get mpmMeltFieldBuf(){return Lt},get mpmGridBuf(){return Rt},get mpmHeaderBuf(){return zt},get mpmSpawnStateBuf(){return Bt},get solidVoxelBuf(){return on()},get wrenchBuf(){return Ut},get emPotBuf(){return Wt},get plasmaExhaustBuf(){return Gt},get simTimeS(){return Xt},get stepIndex(){return Zt},advanceClock(e){Xt+=Math.max(0,Number(e)||0),Zt+=1},resetClock(){Xt=0,Zt=0,qt=0,Jt=0,Yt=0},writeGridHeader:Fe,dispose(){if(!Qt){Qt=!0;for(let e of De)try{e.dispose()}catch{}De.length=0;try{Kt?.dispose?.()}catch{}try{Z?.dispose?.()}catch{}for(let e of $t)try{e.destroy()}catch{}try{cn.destroy()}catch{}}}}}var at=`ulg.unified.executing-law-graph.v1`;function ot(e,{label:t=`ulg-law-graph`}={}){if(!e||e.spatialAuthority!==a.CANONICAL_SS_EPOCH)throw TypeError(`createUnifiedLawGraph requires a valid SpatialWorld with CANONICAL_SS_EPOCH authority`);let n=new Map,r=[],i=!1,c=null,l=0,u=0;function d(e){return Object.freeze({id:e.id,lawNodeId:e.lawNodeId||`law:${e.id}`,orderConstraint:Array.isArray(e.after)&&e.after.length>0?`after:${e.after[e.after.length-1]}`:`root:ss-epoch`,adapterMode:e.adapterMode||o.CELL_LOCAL,spatialAuthority:e.spatialAuthority,reads:Object.freeze(Array.isArray(e.reads)?[...e.reads]:[`ss-epoch-state`]),writes:Object.freeze(Array.isArray(e.writes)?[...e.writes]:[`op-out:${e.id}`]),accumulates:Object.freeze(Array.isArray(e.accumulates)?[...e.accumulates]:[]),pairedVolumeState:e.pairedVolumeState??`not-applicable`,conservedQuantities:Object.freeze(Array.isArray(e.conservedQuantities)?[...e.conservedQuantities]:[`mass`,`momentum`,`energy`]),validityDomain:e.validityDomain||Object.freeze({schroederChartAnchored:!0}),fallbackPolicy:e.fallbackPolicy||s.DORMANT_SKIP})}function f(e){if(!e||typeof e.id!=`string`||typeof e.encodeStep!=`function`)throw TypeError("Law operator must expose string `id` and `encodeStep(encoder, world, dtS, opts)`");if(e.spatialAuthority!==a.CANONICAL_SS_EPOCH)throw Error(`UnifiedLawGraph rejected operator "${e.id}": spatialAuthority must be CANONICAL_SS_EPOCH, got "${e.spatialAuthority}"`);if(n.has(e.id))throw Error(`Duplicate operator id "${e.id}" in UnifiedLawGraph`);return n.set(e.id,e),i=!0,e}function m(){if(!i)return r;let e=new Map,a=new Map;for(let t of n.keys())e.set(t,0),a.set(t,[]);for(let[t,r]of n.entries()){let i=Array.isArray(r.after)?r.after:[];for(let r of i)n.has(r)&&(a.get(r).push(t),e.set(t,e.get(t)+1))}let o=[];for(let[t,n]of e.entries())n===0&&o.push(t);let s=[];for(;o.length>0;){let t=o.shift();s.push(t);for(let n of a.get(t)){let t=e.get(n)-1;e.set(n,t),t===0&&o.push(n)}}if(s.length!==n.size)throw Error(`Cyclic dependency detected in UnifiedLawGraph "${t}"`);r=s;let u=s.map(e=>d(n.get(e)));return c=p({epochId:t,epochGeneration:Math.max(1,l+1),stages:u,requiredStageOrder:s,requireCanonicalSsAuthority:!0,requireExtendedMetadata:!0}),i=!1,r}async function h(r,{readTelemetry:i=!1,operatorParams:a={}}={}){let o=Math.max(1e-7,Number(r)||.001),s=m(),c=[],d=[];for(let t of s){let r=n.get(t);typeof r.isActive!=`function`||r.isActive(e)?c.push(r):d.push(t)}e.writeGridHeader(o,e.simTimeS);for(let t of c)typeof t.prepareStep==`function`&&t.prepareStep(e,o,a[t.id]||{});let f=e.device.createCommandEncoder({label:`${t}-step-${e.stepIndex}`}),p=[];for(let t of c){let n=t.encodeStep(f,e,o,{readTelemetry:i,...a[t.id]||{}});n&&p.push({id:t.id,promiseOrFn:n})}e.device.queue.submit([f.finish()]),u+=1,e.advanceClock(o),l+=1;let h={};if(i&&p.length>0)await Promise.all(p.map(async({id:e,promiseOrFn:t})=>{h[e]=typeof t==`function`?await t():await t}));else for(let e of c)typeof e.getTelemetry==`function`&&(h[e.id]=e.getTelemetry());return{schema:at,executedOnGpu:!0,simTimeS:e.simTimeS,stepIndex:e.stepIndex,dtS:o,activeOperators:c.map(e=>e.id),dormantOperators:d,totalSubmits:u,totalStepsExecuted:l,telemetry:h}}function g(){for(let e of n.values())try{e.dispose?.()}catch{}n.clear()}return Object.freeze({schema:at,spatialAuthority:a.CANONICAL_SS_EPOCH,label:t,registerOperator:f,getTopologicalOrder:()=>[...m()],getEpochScheduler:()=>(m(),c),executeStep:h,getStats:()=>({operatorCount:n.size,totalStepsExecuted:l,totalSubmits:u,spatialAuthority:a.CANONICAL_SS_EPOCH,epochSchedulerSchema:c?.schema||null}),dispose:g})}var st=`unified-mlsmpm-continuum`,ct=Object.freeze({NONE:0,PINNED:1,EXT_HEAT_FLUX:8,HONOR_CUTAWAY:16});function lt(e,t){if(typeof t==`number`&&Number.isFinite(t))return Math.max(0,Math.min(e.count-1,Math.trunc(t)));let n=e.ids[t];return Number.isInteger(n)?n:0}function ut({minM:e,maxM:t,spacingM:n=.4,matId:r=`316LN`,bodyId:i=1,tempK:a=320,flagsFn:o=null,matIdFn:s=null,radiusScale:c=.62,totalMassKg:l=null,materialBank:u=null}={}){let d=u||j(),f=lt(d,r),p=Math.max(.02,Number(n)||.4),m=Math.max(1,Math.round((t[0]-e[0])/p)),h=Math.max(1,Math.round((t[1]-e[1])/p)),g=Math.max(1,Math.round((t[2]-e[2])/p)),_=(t[0]-e[0])/m,v=(t[1]-e[1])/h,y=(t[2]-e[2])/g,b=Math.max(1e-6,_*v*y),x=Math.max(.015,Math.cbrt(b)*c),S=[];for(let t=0;t<g;t+=1){let n=e[2]+(t+.5)*y;for(let r=0;r<h;r+=1){let c=e[1]+(r+.5)*v;for(let l=0;l<m;l+=1){let u=e[0]+(l+.5)*_,p=typeof s==`function`?lt(d,s(u,c,n,l,r,t)):f,m=d.rows[p]||d.rows[0],h=typeof o==`function`?o(u,c,n,l,r,t)>>>0:0;S.push({pos:[u,c,n],vel:[0,0,0],vol0:b,massKg:m.rho0*b,radiusVis:x,halfExt:[.5*_,.5*v,.5*y],shapeKind:0,orient:[1,0,0,0],bondPitchM:Math.max(_,v,y),tempK:a,matId:p,bodyId:i>>>0,flags:h})}}}if(Number.isFinite(l)&&l>0&&S.length>0){let e=S.reduce((e,t)=>e+t.massKg,0),t=l/Math.max(1e-6,e);for(let e of S)e.massKg*=t,e.vol0*=t}return S}function dt({centerM:e=[0,0,0],radiusM:t=1,heightM:n=.5,spacingM:r=.4,matId:i=`SerpentiniteSteel`,bodyId:a=0,tempK:o=350,totalMassKg:s=null,flagsFn:c=null,matIdFn:l=null,radiusScale:u=.64,materialBank:d=null}={}){let f=d||j(),p=lt(f,i),m=Math.max(.02,Number(r)||.4),h=Math.max(1,Math.round(n/m)),g=n/h,_=Math.max(2,Math.round(t/m)),v=t/_,y=[];for(let t=0;t<h;t+=1){let r=-.5*n+(t+.5)*g,i=e[1]+r;for(let t=0;t<_;t+=1){let n=t*v,s=(t+1)*v,d=.5*(n+s),h=t===0?Math.max(8,Math.round(2*Math.PI*Math.max(d,.5*v)/m)):Math.max(12,Math.round(2*Math.PI*d/m)),_=2*Math.PI/h,b=d*_,x=Math.max(1e-6,.5*(s*s-n*n)*_*g),S=Math.max(.02,Math.cbrt(x)*u);for(let t=0;t<h;t+=1){let n=(t+.5)/h*Math.PI*2,s=Math.cos(n),u=Math.sin(n),m=e[0]+d*s,C=e[2]+d*u,w=typeof l==`function`?lt(f,l(m,i,C,d,r,n)):p,T=f.rows[w]||f.rows[0],E=typeof c==`function`?c(m,i,C,d,r,n)>>>0:0;y.push({pos:[m,i,C],vel:[0,0,0],vol0:x,massKg:T.rho0*x,radiusVis:S,halfExt:[.5*v,.5*g,.5*_],shapeKind:1,orient:[s,0,u,d],bondPitchM:Math.max(v,g,b),tempK:o,matId:w,bodyId:a>>>0,flags:E})}}}if(Number.isFinite(s)&&s>0&&y.length>0){let e=y.reduce((e,t)=>e+t.massKg,0),t=s/Math.max(1e-6,e);for(let e of y)e.massKg*=t,e.vol0*=t}return y}function ft({centerM:e=[0,0,0],innerRM:t=4.6,outerRM:n=5.6,heightM:r=.7,spacingM:i=.45,matId:a=`Concrete`,bodyId:o=2,tempK:s=330,flagsFn:c=null,matIdFn:l=null,radiusScale:u=.62,materialBank:d=null}={}){let f=d||j(),p=lt(f,a),m=Math.max(.02,Number(i)||.45),h=Math.max(1,Math.round(r/m)),g=r/h,_=Math.max(1,Math.round((n-t)/m)),v=(n-t)/_,y=[];for(let n=0;n<h;n+=1){let i=-.5*r+(n+.5)*g,a=e[1]+i;for(let n=0;n<_;n+=1){let r=t+n*v,d=t+(n+1)*v,h=.5*(r+d),_=Math.max(12,Math.round(2*Math.PI*h/m)),b=2*Math.PI/_,x=h*b,S=Math.max(1e-6,.5*(d*d-r*r)*b*g),C=Math.max(.02,Math.cbrt(S)*u);for(let t=0;t<_;t+=1){let n=(t+.5)/_*Math.PI*2,r=Math.cos(n),u=Math.sin(n),d=e[0]+h*r,m=e[2]+h*u,w=typeof l==`function`?lt(f,l(d,a,m,h,i,n)):p,T=f.rows[w]||f.rows[0],E=typeof c==`function`?c(d,a,m,h,i,n)>>>0:0;y.push({pos:[d,a,m],vel:[0,0,0],vol0:S,massKg:T.rho0*S,radiusVis:C,halfExt:[.5*v,.5*g,.5*b],shapeKind:1,orient:[r,0,u,h],bondPitchM:Math.max(v,g,x),tempK:s,matId:w,bodyId:o>>>0,flags:E})}}}return y}function pt({columns:e=[],yMinM:t=-2.8,yMaxM:n=2.6,spacingM:r=.55,colRadiusM:i=.24,matId:a=`UO2`,bodyId:o=3,tempK:s=820,flagsFn:c=null,matIdFn:l=null,radiusScale:u=.6,materialBank:d=null}={}){let f=d||j(),p=lt(f,a),m=Math.max(.03,Number(r)||.55),h=Math.max(2,Math.round((n-t)/m)),g=(n-t)/h,_=Math.max(1e-6,Math.PI*i*i*g),v=Math.max(.02,Math.min(i*1.12,Math.cbrt(_)*u)),y=[];for(let n=0;n<e.length;n+=1){let[r,a]=e[n];for(let e=0;e<h;e+=1){let u=t+(e+.5)*g,d=typeof l==`function`?lt(f,l(r,u,a,n,e)):p,m=f.rows[d]||f.rows[0],h=typeof c==`function`?c(r,u,a,n,e)>>>0:0;y.push({pos:[r,u,a],vel:[0,0,0],vol0:_,massKg:m.rho0*_,radiusVis:v,halfExt:[i,.5*g,i],shapeKind:2,orient:[1,0,0,0],bondPitchM:g,bondGroup:`col-${n}`,tempK:s,matId:d,bodyId:o>>>0,flags:h})}}return y}function mt(e=[],{spareCapacity:t=256,materialBank:n=null,enableBonds:r=!0,maxBondsPerParticle:i=14}={}){let a=n||j(),o=e.length,s=Math.max(o+Math.max(0,Math.trunc(t)),Math.max(1,o)),c=new Float32Array(o*32),l=new Uint32Array(o*4),u=new Float32Array(o*8),d=new Float64Array(o),f=new Float64Array(o),p=new Uint32Array(o),m=new Map,h=0,g=0,_=0;for(let t=0;t<o;t+=1){let n=e[t],i=t*32,o=t*4,s=t*8,v=lt(a,n.matId),y=a.rows[v]||a.rows[0],b=Math.max(1e-4,Number(n.massKg)||1),x=Math.max(1e-7,Number(n.vol0)||b/Math.max(1,y.rho0)),S=Number.isFinite(n.tempK)?n.tempK:300,C=Number.isFinite(n.meltFrac)?Math.max(0,Math.min(1,n.meltFrac)):+(S>y.Tm),w=Math.max(.01,Number(n.radiusVis)||.25),T=Math.max(.015,.5*Math.cbrt(x)),E=n.halfExt||[T,T,T],D=Number.isFinite(n.shapeKind)?n.shapeKind:0,O=n.orient||[1,0,0,0];if(c[i+0]=n.pos[0],c[i+1]=n.pos[1],c[i+2]=n.pos[2],c[i+3]=b,c[i+4]=n.vel?.[0]||0,c[i+5]=n.vel?.[1]||0,c[i+6]=n.vel?.[2]||0,c[i+7]=x,c[i+8]=1,c[i+9]=0,c[i+10]=0,c[i+11]=1,c[i+12]=0,c[i+13]=1,c[i+14]=0,c[i+15]=0,c[i+16]=0,c[i+17]=0,c[i+18]=1,c[i+19]=w,c[i+20]=0,c[i+21]=0,c[i+22]=0,c[i+23]=C,c[i+24]=0,c[i+25]=0,c[i+26]=0,c[i+27]=0,c[i+28]=0,c[i+29]=0,c[i+30]=0,c[i+31]=S,l[o+0]=v>>>0,l[o+1]=(n.bodyId??0)>>>0,l[o+2]=(n.flags??0)>>>0,l[o+3]=4294967295,u[s+0]=Math.max(.005,Number(E[0])||T),u[s+1]=Math.max(.005,Number(E[1])||T),u[s+2]=Math.max(.002,Number(E[2])||T),u[s+3]=D,u[s+4]=Number.isFinite(O[0])?O[0]:1,u[s+5]=Number.isFinite(O[1])?O[1]:0,u[s+6]=Number.isFinite(O[2])?O[2]:0,u[s+7]=Number.isFinite(O[3])?O[3]:0,d[t]=x,f[t]=Math.max(.03,Number(n.bondPitchM)||Math.max(2*u[s+0],2*u[s+1],2*T)),p[t]=(n.flags??0)>>>0,r&&C<.35){let e=`${(n.bodyId??0)>>>0}:${n.bondGroup??``}`,r=m.get(e);r||(r=[],m.set(e,r)),r.push(t)}h+=b,(n.bodyId??0)===0&&(g+=b,_+=b*n.pos[1])}let v=[],y=new Uint32Array(o);if(r&&o>1){let t=Math.max(4,Math.min(24,Math.trunc(i)||14)),n=new Set;for(let r of m.values()){let i=r.length;if(!(i<2))for(let a=0;a<i;a+=1){let s=r[a],c=e[s].pos,l=f[s],u=[];for(let t=0;t<i;t+=1){if(a===t)continue;let n=r[t],i=e[n].pos,o=i[0]-c[0],s=i[1]-c[1],d=i[2]-c[2],p=1.82*Math.max(l,f[n]);if(Math.abs(o)>p||Math.abs(s)>p||Math.abs(d)>p)continue;let m=o*o+s*s+d*d;m>1e-6&&m<=p*p&&u.push([n,Math.sqrt(m)])}u.sort((e,t)=>e[1]-t[1]);let m=Math.min(t,u.length);for(let e=0;e<m;e+=1){let t=u[e][0],r=u[e][1],i=s<t?s:t,a=s<t?t:s,c=p[i],l=p[a];if(c&1&&l&1&&!(c&12)&&!(l&12))continue;let m=i*o+a;if(n.has(m))continue;n.add(m);let h=r>1.24*Math.min(f[i],f[a]),g=Math.min(d[i],d[a])/Math.max(.02,r)*(h?.65:1);v.push([i,a,h?3:1,r,g]),y[i]+=1,y[a]+=1}}}}let b=v.length,x=new ArrayBuffer(Math.max(1,b)*32),S=new Uint32Array(x),C=new Float32Array(x);for(let e=0;e<b;e+=1){let[t,n,r,i,a]=v[e],o=e*8;S[o+0]=t>>>0,S[o+1]=n>>>0,S[o+2]=r>>>0,S[o+3]=(Math.min(65535,Math.max(1,y[t]))&65535|(Math.min(65535,Math.max(1,y[n]))&65535)<<16)>>>0,C[o+4]=i,C[o+5]=a,C[o+6]=0,C[o+7]=0}let w=o>0?Math.max(.001,h/o):10,T=g>0?_/g:0,E=0,D=0;if(g>0)for(let t=0;t<o;t+=1){let n=e[t];if((n.bodyId??0)===0){let e=Math.max(1e-4,Number(n.massKg)||1);E+=e*n.pos[0],D+=e*n.pos[2]}}let O=g>0?E/g:0,k=g>0?D/g:0,A=0,M=0,N=0;if(g>0)for(let t=0;t<o;t+=1){let n=e[t];if((n.bodyId??0)===0){let e=Math.max(1e-4,Number(n.massKg)||1),t=n.pos[0]-O,r=n.pos[1]-T,i=n.pos[2]-k;A+=e*t*t,M+=e*r*r,N+=e*i*i}}let ee=g>0&&M>A,te=g>0&&M>N;return{particlesInit:c,metaInit:l,geomInit:u,bondsInit:x,bondCount:b,initCount:o,capacity:s,meanMassKg:w,body0InitComY:T,body0InitProlate:ee&&te,body0ProlateXY:ee,body0ProlateZY:te}}var ht=`
struct MpmParams {
  grid_dims: vec4<u32>,    // x=nx, y=ny, z=nz, w=node_count
  counts: vec4<u32>,       // x=capacity, y=solid_elem_count, z=has_fluid (0/1), w=has_neutrons (0/1)
  origin_dt: vec4<f32>,    // xyz=mpm_min (m), w=dt_sub (s)
  spacing_g: vec4<f32>,    // xyz=dx,dy,dz (m), w=gravity_y (m/s^2)
  scale_fric: vec4<f32>,   // x=mass_ref_kg, y=floor_y_m, z=mu_friction, w=vel_drag_s1
  fsi0: vec4<f32>,         // x=fluid_fsi_drag_cd (default 1.15), y=fluid_fsi_max_accel (m/s^2), z=vel_scale_si (0 -> 1.0), w=reserved
  fsi1: vec4<f32>,         // xyz=reserved, w=ambient_temp_k
  heat0: vec4<f32>,        // x=ext_heat_flux_wm2, y=ext_heat_thick_m, z=cool_h_wm2k, w=cool_sink_temp_k
  heat1: vec4<f32>,        // x=nuc_heat_scale, y=ext_heat_area_m2 (>0 couples GPU plasma_exhaust.x / area), z=fluid_cool_h_wm3k, w=use_fluid_cooling_for_ext (0/1)
  spawn_cfg: vec4<u32>,    // x=spawn_role_mask (bit r enables spawning from shell role r), yzw=reserved
  obs0: vec4<f32>,         // x=cyl_cx, y=cyl_cz, z=cyl_r_max (<=0 disabled), w=cyl_y_max
  melt_cfg: vec4<u32>,     // x=melt_nx, y=melt_ny, z=melt_nz, w=bond_count
  interact0: vec4<f32>,    // xyz=tool world pos (m), w=mode (0=none, 1=grab, 2=torch, 3=cryo)
  interact1: vec4<f32>,    // x=power_w, y=radius_m, z=rigid_body_count, w=rigid_sub_count
};
`,gt=`
${w}
${v}
${y}
${ht}

struct RigidBodyStateMpm {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,   // x=subOff, y=subCnt, z=primaryMatIdx, w=flags
  thermo: vec4<f32>, // x=avgTempK, y=intactFrac, z=initMassKg, w=reserved
  diag: vec4<f32>,
};

struct RigidSubPrimMpm {
  lpos_shape: vec4<f32>,
  lquat: vec4<f32>,
  scale_inner: vec4<f32>,
  sub_meta: vec4<f32>, // x=bodyIdx, y=matIdx, z=teeth, w=cavityFill
  mag_curr: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read_write> rigid_bodies: array<RigidBodyStateMpm>;
@group(0) @binding(3) var<storage, read_write> rigid_subs: array<RigidSubPrimMpm>;
@group(0) @binding(4) var<storage, read_write> mpm_header: UnifiedMpmHeader;
@group(0) @binding(5) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(6) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(7) var<storage, read_write> mpm_geom: array<UnifiedMpmCellGeom>;

fn mpm_q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn mpm_q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn mpm_q_to_mat3(q: vec4<f32>) -> mat3x3<f32> {
  let qn = normalize(select(vec4<f32>(0.0, 0.0, 0.0, 1.0), q, dot(q, q) > 1.0e-8));
  return mat3x3<f32>(
    mpm_q_rot(qn, vec3<f32>(1.0, 0.0, 0.0)),
    mpm_q_rot(qn, vec3<f32>(0.0, 1.0, 0.0)),
    mpm_q_rot(qn, vec3<f32>(0.0, 0.0, 1.0))
  );
}

fn mpm_hash3(seed_in: u32) -> vec3<f32> {
  var x = seed_in * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  x = (x >> 22u) ^ x;
  var y = (seed_in + 1013904223u) * 747796405u + 2891336453u;
  y = ((y >> ((y >> 28u) + 4u)) ^ y) * 277803737u;
  y = (y >> 22u) ^ y;
  var z = (seed_in + 2246822519u) * 747796405u + 2891336453u;
  z = ((z >> ((z >> 28u) + 4u)) ^ z) * 277803737u;
  z = (z >> 22u) ^ z;
  return vec3<f32>(f32(x & 0xffffu), f32(y & 0xffffu), f32(z & 0xffffu)) * (1.0 / 65535.0);
}

@compute @workgroup_size(64)
fn mpm_spawn_melted_rigid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u32(max(0.0, round(mp.interact1.z)));
  if (bi >= bcnt || bi >= arrayLength(&rigid_bodies)) { return; }
  var b = rigid_bodies[bi];
  // Already melted/fractured & transferred to continuum (or inactive)
  if (b.thermo.y < 0.05) { return; }

  let max_m = max(1u, arrayLength(&materials)) - 1u;
  let mat_id = min(max_m, u32(max(0.0, round(b.info.z))));
  let mat = materials[mat_id];
  let t_melt = max(250.0, mat.thermo.x);
  let t_boil_m = max(t_melt + 100.0, mat.thermo.y);
  let b_spd_init = select(0.0, length(b.lin_mom_drag.xyz) / max(1.0e-4, b.pos_m.w), b.pos_m.w > 0.01);
  let vel_scale_si = select(1.0, mp.fsi0.z, mp.fsi0.z > 0.0);
  // Hypervelocity impact timescale (us) << thermal melt-flow timescale: let rigid swept shock collide first!
  if ((b_spd_init * vel_scale_si) >= 2000.0 && b.thermo.x < 1.0e5) { return; }
  // Trigger mass-conserving rigid -> MPM transition on EITHER:
  //   (1) full Gate 1-2 thermal melting/vaporization (ready_melt), OR
  //   (2) mechanical structural collapse under supercritical blast/stress (ready_fracture: b.thermo.y <= 0.15)!
  let ready_melt = (b.thermo.w >= 0.999) || (b.thermo.x > t_melt + 1.0);
  let ready_fracture = (!ready_melt) && (b.thermo.y <= 0.15);
  if (!ready_melt && !ready_fracture) { return; }
  let is_vaporized = ready_melt && ((b.thermo.w >= 1.999) || (b.thermo.x > t_boil_m + 1.0));

  let sub_off = u32(max(0.0, round(b.info.x)));
  let sub_cnt = max(1u, u32(max(0.0, round(b.info.y))));
  let max_subs = arrayLength(&rigid_subs);
  if (sub_off >= max_subs) { return; }

  let cap_lim = min(mp.counts.x, mpm_header.capacity);
  let want = select(select(27u, 12u, is_vaporized), min(64u, max(24u, sub_cnt * 6u)), ready_fracture);
  var base_slot = cap_lim;
  var n_claimed = 0u;
  loop {
    let cur = atomicLoad(&mpm_header.active_count);
    if (cur >= cap_lim) { break; }
    let avail = min(want, cap_lim - cur);
    let claim = atomicCompareExchangeWeak(&mpm_header.active_count, cur, cur + avail);
    if (claim.exchanged) {
      base_slot = cur;
      n_claimed = avail;
      break;
    }
  }
  if (n_claimed == 0u) { return; }
  atomicAdd(&mpm_header.spawned_count, n_claimed);

  let mass_tot = max(0.05, select(b.thermo.z, b.pos_m.w, b.pos_m.w > 0.01));
  let m_p = mass_tot / f32(n_claimed);
  let rho0 = max(100.0, mat.mech.x);
  let vol0 = m_p / rho0;
  let vis_r_melt = clamp(pow(vol0 * 0.75, 1.0 / 3.0) * 1.45, 0.035, 0.16);
  let h_half_melt = max(0.02, 0.5 * pow(vol0, 1.0 / 3.0));
  let v_cm = select(vec3<f32>(0.0), b.lin_mom_drag.xyz / max(1.0e-4, b.pos_m.w), b.pos_m.w > 0.01);
  let inv_I = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5)), b.pos_m.w > 0.01);
  let q_inv = vec4<f32>(-b.quat.xyz, b.quat.w);
  let w_b = mpm_q_rot(b.quat, mpm_q_rot(q_inv, b.ang_mom_drag.xyz) * inv_I);
  let blast_vec = select(vec3<f32>(0.0), b.diag.xyz, ready_fracture && b.diag.w > 0.5);
  let blast_spd = length(blast_vec);
  let blast_dir = select(vec3<f32>(1.0, 0.2, 0.0), blast_vec / max(1.0e-4, blast_spd), blast_spd > 0.5);

  var unspawned_cnt = 0u;
  if (ready_fracture) {
    for (var j = 0u; j < sub_cnt; j = j + 1u) {
      let sj = min(max_subs - 1u, sub_off + j);
      if (rigid_subs[sj].state.z < 1.5) { unspawned_cnt = unspawned_cnt + 1u; }
    }
  }

  for (var k = 0u; k < n_claimed; k = k + 1u) {
    let slot = base_slot + k;
    var si = min(max_subs - 1u, sub_off + (k % sub_cnt));
    if (ready_fracture && unspawned_cnt > 0u && unspawned_cnt < sub_cnt) {
      let target_ord = k % unspawned_cnt;
      var seen = 0u;
      for (var j = 0u; j < sub_cnt; j = j + 1u) {
        let sj = min(max_subs - 1u, sub_off + j);
        if (rigid_subs[sj].state.z < 1.5) {
          if (seen == target_ord) { si = sj; break; }
          seen = seen + 1u;
        }
      }
    }
    let sub = rigid_subs[si];
    let h3 = mpm_hash3(bi * 997u + k * 131u + si * 17u);
    let sub_k = k / max(1u, select(sub_cnt, unspawned_cnt, ready_fracture && unspawned_cnt > 0u));
    let ix = select(k % 3u, sub_k % 3u, ready_fracture);
    let iy = select((k / 3u) % 3u, (sub_k / 3u) % 2u, ready_fracture);
    let iz = select((k / 9u) % 3u, (sub_k / 6u) % 2u, ready_fracture);
    let f3 = select(
      vec3<f32>(f32(ix) - 1.0, f32(iy) - 1.0, f32(iz) - 1.0) * 0.55,
      vec3<f32>((f32(ix) - 1.0) * 0.62 + (h3.x - 0.5) * 0.28, (f32(iy) - 0.5) * 0.95 + (h3.y - 0.5) * 0.25, (f32(iz) - 0.5) * 0.95 + (h3.z - 0.5) * 0.28),
      ready_fracture
    );
    let wp_sub = b.pos_m.xyz + mpm_q_rot(b.quat, sub.lpos_shape.xyz);
    let wq_sub = mpm_q_mul(b.quat, sub.lquat);
    let lp = f3 * max(vec3<f32>(0.02), sub.scale_inner.xyz);
    var p_world = wp_sub + mpm_q_rot(wq_sub, lp);
    let s_mat_id = min(max_m, u32(max(0.0, round(sub.sub_meta.y))));

    if (ready_fracture) {
      let sc_s = max(vec3<f32>(0.04), sub.scale_inner.xyz);
      let h_chunk = clamp(sc_s * vec3<f32>(0.36, 0.44, 0.42) * (vec3<f32>(0.72) + h3 * 0.48), vec3<f32>(0.045), vec3<f32>(3.4));
      let r_floor = clamp(min(h_chunk.x, min(h_chunk.y, h_chunk.z)), 0.03, 2.5);
      p_world.y = max(mp.scale_fric.y + r_floor, p_world.y);
      let rel_c = p_world - b.pos_m.xyz;
      let rel_dir = select(blast_dir, normalize(rel_c), length(rel_c) > 0.05);
      let v_burst = blast_vec * (0.68 + 0.52 * h3.x)
        + rel_dir * (0.28 * blast_spd + 4.0)
        + vec3<f32>((h3.x - 0.5) * 0.35, 0.24 + 0.36 * h3.y, (h3.z - 0.5) * 0.35) * max(12.0, blast_spd);
      let v_pt = clamp(v_cm + cross(w_b, rel_c) + v_burst, vec3<f32>(-140.0), vec3<f32>(140.0));
      let r_sub = mpm_q_to_mat3(wq_sub);
      let omega_t = (h3 - vec3<f32>(0.5)) * clamp(2.8 + blast_spd * 0.12, 2.5, 11.0);

      var pt: UnifiedMpmParticle;
      pt.pos_m = vec4<f32>(p_world, m_p);
      pt.vel_v0 = vec4<f32>(v_pt, max(1.0e-5, 8.0 * h_chunk.x * h_chunk.y * h_chunk.z));
      pt.f0_j = vec4<f32>(r_sub[0], 1.0);
      pt.f1_ep = vec4<f32>(r_sub[1], 0.25);
      pt.f2_r = vec4<f32>(r_sub[2], r_floor);
      pt.c0_mf = vec4<f32>(omega_t, 0.0); // Solid fractured structural rubble (melt_f = 0.0) with ballistic spin in c0!
      pt.c1_dm = vec4<f32>(0.0, 0.0, 0.0, 0.96);
      pt.c2_t = vec4<f32>(0.0, 0.0, 0.0, max(300.0, b.thermo.x));
      particles[slot] = pt;

      var mt: UnifiedMpmMeta;
      mt.mat_id = s_mat_id;
      mt.body_id = 4u + bi;
      mt.flags = 0u;
      mt.source_elem_idx = 0xffffffffu;
      mpm_meta[slot] = mt;

      var gm: UnifiedMpmCellGeom;
      gm.half_ext = vec4<f32>(h_chunk, 0.0);
      gm.orient = vec4<f32>(1.0, 0.0, 0.0, 0.0);
      mpm_geom[slot] = gm;
    } else {
      // Exact momentum-conserving radial vaporization expansion velocity when a body has paid
      // full Gate 1-2 dh_fus + dh_vap past T_boil (e.g. prompt-critical fission excursion or fireball flash!):
      var v_exp = vec3<f32>(0.0);
      if (is_vaporized || b.thermo.x > t_boil_m) {
        let r_out_v = p_world - b.pos_m.xyz;
        let r_out_len = length(r_out_v);
        if (r_out_len > 1.0e-4) {
          let cp_m = max(120.0, mat.thermo.z);
          let exp_cap = select(24.0, 120.0, b.thermo.x > 5.0e4);
          let spd_exp = min(exp_cap, max(4.5, sqrt(max(0.0, 2.0 * cp_m * max(50.0, b.thermo.x - t_boil_m) * 0.14))));
          v_exp = (r_out_v / r_out_len) * spd_exp;
        }
      }
      let v_lim = select(28.0, 140.0, b.thermo.x > 5.0e4);
      let v_pt = clamp(v_cm + cross(w_b, p_world - b.pos_m.xyz) + v_exp, vec3<f32>(-v_lim), vec3<f32>(v_lim));

      var pt: UnifiedMpmParticle;
      pt.pos_m = vec4<f32>(p_world, m_p);
      pt.vel_v0 = vec4<f32>(v_pt, vol0);
      pt.f0_j = vec4<f32>(1.0, 0.0, 0.0, 1.0);
      pt.f1_ep = vec4<f32>(0.0, 1.0, 0.0, 0.0);
      pt.f2_r = vec4<f32>(0.0, 0.0, 1.0, vis_r_melt);
      pt.c0_mf = vec4<f32>(0.0, 0.0, 0.0, select(clamp(b.thermo.w, 1.0, 1.99), 2.0, is_vaporized)); // Continuous 1st-Law phase handoff (1.0..1.99 boiling liquid, 2.0 vapor!)
      pt.c1_dm = vec4<f32>(0.0, 0.0, 0.0, 0.0);
      pt.c2_t = vec4<f32>(0.0, 0.0, 0.0, max(t_melt + 5.0, b.thermo.x));
      particles[slot] = pt;

      var mt: UnifiedMpmMeta;
      mt.mat_id = s_mat_id;
      mt.body_id = 4u + bi;
      mt.flags = select(0u, 32u, is_vaporized); // bit 5 (32u) = dispersing vaporized gas puff (never splats as floor puddle!)
      mt.source_elem_idx = 0xffffffffu;
      mpm_meta[slot] = mt;

      var gm: UnifiedMpmCellGeom;
      gm.half_ext = vec4<f32>(h_half_melt, h_half_melt, h_half_melt, 0.0);
      gm.orient = vec4<f32>(1.0, 0.0, 0.0, 0.0);
      mpm_geom[slot] = gm;
    }
  }

  if (ready_fracture) {
    for (var j = 0u; j < sub_cnt; j = j + 1u) {
      let sj = min(max_subs - 1u, sub_off + j);
      rigid_subs[sj].state.z = 2.0;
    }
  }

  // Zero rigid body intactness & mass so PPF contact + voxel raster + rigid renderer immediately hand off!
  // Preserve phaseState in b.thermo.w (0.0 = mechanically fractured solid rubble, 1.0 = melted liquid, 2.0 = vaporized gas/plasma).
  b.thermo.y = 0.0;
  b.thermo.w = select(select(1.0, 2.0, is_vaporized), 0.0, ready_fracture);
  b.pos_m.w = 0.0;
  b.lin_mom_drag = vec4<f32>(0.0);
  b.ang_mom_drag = vec4<f32>(0.0);
  rigid_bodies[bi] = b;
}

// Companion component-level spawner: when an individual fragile sub-primitive (e.g. glass facade, thin roof deck,
// rooftop mast) exceeds its Gate 1-2 Kirchhoff plate / Gibson-Ashby fracture limit (sub.state.z in [1.0, 1.5))
// while its stronger parent steel/concrete skeleton remains standing, blow that sub-primitive out into live
// tumbling 3D MPM shards without destroying the intact skeleton!
@compute @workgroup_size(64)
fn mpm_spawn_fractured_subs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let si = gid.x;
  let scnt = u32(max(0.0, round(mp.interact1.w)));
  if (si >= scnt || si >= arrayLength(&rigid_subs)) { return; }
  var sub = rigid_subs[si];
  if (sub.state.z < 1.0 || sub.state.z >= 1.5) { return; }

  let bi = u32(max(0.0, round(sub.sub_meta.x)));
  if (bi >= arrayLength(&rigid_bodies)) { return; }
  let b = rigid_bodies[bi];
  // If whole parent body collapsed/melted, mpm_spawn_melted_rigid handles all remaining subs cleanly.
  if (b.thermo.y <= 0.15) { return; }

  let cap_lim = min(mp.counts.x, mpm_header.capacity);
  let want = 8u;
  var base_slot = cap_lim;
  var n_claimed = 0u;
  loop {
    let cur = atomicLoad(&mpm_header.active_count);
    if (cur >= cap_lim) { break; }
    let avail = min(want, cap_lim - cur);
    let claim = atomicCompareExchangeWeak(&mpm_header.active_count, cur, cur + avail);
    if (claim.exchanged) {
      base_slot = cur;
      n_claimed = avail;
      break;
    }
  }
  rigid_subs[si].state.z = 2.0;
  if (n_claimed == 0u) { return; }
  atomicAdd(&mpm_header.spawned_count, n_claimed);

  let max_m = max(1u, arrayLength(&materials)) - 1u;
  let s_mat_id = min(max_m, u32(max(0.0, round(sub.sub_meta.y))));
  let mat = materials[s_mat_id];
  let sc_s = max(vec3<f32>(0.03), sub.scale_inner.xyz);
  let v_sub_est = 8.0 * sc_s.x * sc_s.y * sc_s.z;
  let m_p = max(0.05, (v_sub_est * max(100.0, mat.mech.x) * 0.08) / f32(n_claimed));
  let wp_sub = b.pos_m.xyz + mpm_q_rot(b.quat, sub.lpos_shape.xyz);
  let wq_sub = mpm_q_mul(b.quat, sub.lquat);
  let r_sub = mpm_q_to_mat3(wq_sub);
  let v_cm = select(vec3<f32>(0.0), b.lin_mom_drag.xyz / max(1.0e-4, b.pos_m.w), b.pos_m.w > 0.01);
  let inv_I = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5)), b.pos_m.w > 0.01);
  let q_inv = vec4<f32>(-b.quat.xyz, b.quat.w);
  let w_b = mpm_q_rot(b.quat, mpm_q_rot(q_inv, b.ang_mom_drag.xyz) * inv_I);

  let b_vec = select(vec3<f32>(1.0, 0.15, 0.0) * max(10.0, sub.state.w), b.diag.xyz, b.diag.w > 0.5 && length(b.diag.xyz) > 0.5);
  let b_spd = max(length(b_vec), max(8.0, sub.state.w));
  let b_dir = normalize(select(vec3<f32>(1.0, 0.15, 0.0), b_vec, length(b_vec) > 0.5));

  for (var k = 0u; k < n_claimed; k = k + 1u) {
    let slot = base_slot + k;
    let h3 = mpm_hash3(si * 733u + k * 97u + bi * 29u);
    let ix = k % 2u;
    let iy = (k / 2u) % 2u;
    let iz = (k / 4u) % 2u;
    let f3 = vec3<f32>((f32(ix) - 0.5) * 0.96, (f32(iy) - 0.5) * 0.96, (f32(iz) - 0.5) * 0.96);
    var p_world = wp_sub + mpm_q_rot(wq_sub, f3 * sc_s);
    let h_chunk = clamp(sc_s * vec3<f32>(0.44, 0.44, 0.44) * (vec3<f32>(0.76) + h3 * 0.36), vec3<f32>(0.04), vec3<f32>(2.6));
    let r_floor = clamp(min(h_chunk.x, min(h_chunk.y, h_chunk.z)), 0.03, 2.0);
    p_world.y = max(mp.scale_fric.y + r_floor, p_world.y);
    let rel_c = p_world - b.pos_m.xyz;
    let v_shard = b_dir * (b_spd * (0.72 + 0.48 * h3.x))
      + vec3<f32>((h3.x - 0.5) * 0.4, 0.22 + 0.35 * h3.y, (h3.z - 0.5) * 0.4) * b_spd;
    let v_pt = clamp(v_cm + cross(w_b, rel_c) + v_shard, vec3<f32>(-140.0), vec3<f32>(140.0));
    let omega_t = (h3 - vec3<f32>(0.5)) * clamp(3.5 + b_spd * 0.14, 3.0, 14.0);

    var pt: UnifiedMpmParticle;
    pt.pos_m = vec4<f32>(p_world, m_p);
    pt.vel_v0 = vec4<f32>(v_pt, max(1.0e-5, 8.0 * h_chunk.x * h_chunk.y * h_chunk.z));
    pt.f0_j = vec4<f32>(r_sub[0], 1.0);
    pt.f1_ep = vec4<f32>(r_sub[1], 0.3);
    pt.f2_r = vec4<f32>(r_sub[2], r_floor);
    pt.c0_mf = vec4<f32>(omega_t, 0.0);
    pt.c1_dm = vec4<f32>(0.0, 0.0, 0.0, 0.96);
    pt.c2_t = vec4<f32>(0.0, 0.0, 0.0, max(300.0, b.thermo.x));
    particles[slot] = pt;

    var mt: UnifiedMpmMeta;
    mt.mat_id = s_mat_id;
    mt.body_id = 4u + bi;
    mt.flags = 0u;
    mt.source_elem_idx = 0xffffffffu;
    mpm_meta[slot] = mt;

    var gm: UnifiedMpmCellGeom;
    gm.half_ext = vec4<f32>(h_chunk, 0.0);
    gm.orient = vec4<f32>(1.0, 0.0, 0.0, 0.0);
    mpm_geom[slot] = gm;
  }
}
`,_t=`
${w}
${T}
${v}
${y}
${ht}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> solid_nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> solid_elems: array<UnifiedShellElem>;
@group(0) @binding(4) var<storage, read_write> spawn_state: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> mpm_header: UnifiedMpmHeader;
@group(0) @binding(6) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(7) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;

@compute @workgroup_size(64)
fn mpm_spawn_from_shells(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= mp.counts.y) { return; }
  let el = solid_elems[e];
  let intact = el.geom1.w;
  // Strictly spawn ONLY once Kirchhoff-Love shell has actually ruptured/melted (intact < 0.5) -> zero mass/latent-heat duplication!
  if (intact >= 0.5) { return; }

  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let role = (el.nodes_mat.w >> 8u) & 0xffu;
  if (role >= 32u || ((mp.spawn_cfg.x & (1u << role)) == 0u)) { return; }

  let cas = atomicCompareExchangeWeak(&spawn_state[e], 0u, 1u);
  if (!cas.exchanged) { return; }

  let cap_lim = min(mp.counts.x, mpm_header.capacity);
  var slot = 0xffffffffu;
  loop {
    let cur = atomicLoad(&mpm_header.active_count);
    if (cur >= cap_lim) { break; }
    let claim = atomicCompareExchangeWeak(&mpm_header.active_count, cur, cur + 1u);
    if (claim.exchanged) {
      slot = cur;
      break;
    }
  }
  if (slot >= cap_lim) { return; }
  atomicAdd(&mpm_header.spawned_count, 1u);

  let mat = materials[mat_id];
  let t_e = el.state.w;
  let is_melted = (t_e >= mat.thermo.x);
  let max_node = max(1u, arrayLength(&solid_nodes)) - 1u;
  let n0 = solid_nodes[min(el.nodes_mat.x, max_node)];
  let n1 = solid_nodes[min(el.nodes_mat.y, max_node)];
  let n2 = solid_nodes[min(el.nodes_mat.z, max_node)];
  let p0 = n0.rest_m.xyz + n0.disp_t.xyz;
  let p1 = n1.rest_m.xyz + n1.disp_t.xyz;
  let p2 = n2.rest_m.xyz + n2.disp_t.xyz;
  let cent = (p0 + p1 + p2) * (1.0 / 3.0);
  let vel = (n0.vel_bc.xyz + n1.vel_bc.xyz + n2.vel_bc.xyz) * (1.0 / 3.0);

  let rho0 = max(100.0, mat.mech.x);
  let mass = max(0.05, el.geom1.z);
  let vol0 = mass / rho0;
  let vis_r = clamp(pow(vol0 * 0.75, 1.0 / 3.0) * 1.45, 0.04, 0.32);
  let melt_f = select(0.0, 1.0, is_melted);
  let dmg = select(1.0, 0.0, is_melted);

  var p: UnifiedMpmParticle;
  p.pos_m = vec4<f32>(cent, mass);
  p.vel_v0 = vec4<f32>(clamp(vel, vec3<f32>(-25.0), vec3<f32>(25.0)), vol0);
  p.f0_j = vec4<f32>(1.0, 0.0, 0.0, 1.0);
  p.f1_ep = vec4<f32>(0.0, 1.0, 0.0, dmg * 0.25);
  p.f2_r = vec4<f32>(0.0, 0.0, 1.0, vis_r);
  p.c0_mf = vec4<f32>(0.0, 0.0, 0.0, melt_f);
  p.c1_dm = vec4<f32>(0.0, 0.0, 0.0, dmg);
  p.c2_t = vec4<f32>(0.0, 0.0, 0.0, select(max(1.9, mp.fsi1.w), t_e, t_e >= 1.9));
  particles[slot] = p;

  var m: UnifiedMpmMeta;
  m.mat_id = mat_id;
  m.body_id = 4u + role;
  m.flags = 0u;
  m.source_elem_idx = e;
  mpm_meta[slot] = m;
}
`,vt=`
${ht}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read_write> grid: array<atomic<u32>>;

@compute @workgroup_size(64)
fn mpm_clear_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.grid_dims.w) { return; }
  let b = i * 8u;
  atomicStore(&grid[b + 0u], 0u);
  atomicStore(&grid[b + 1u], 0u);
  atomicStore(&grid[b + 2u], 0u);
  atomicStore(&grid[b + 3u], 0u);
  atomicStore(&grid[b + 4u], 0u);
  atomicStore(&grid[b + 5u], 0u);
  atomicStore(&grid[b + 6u], 0u);
  atomicStore(&grid[b + 7u], 0u);
}

@compute @workgroup_size(64)
fn mpm_grid_update(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= mp.grid_dims.w) { return; }
  let b = idx * 8u;
  let m = bitcast<f32>(atomicLoad(&grid[b + 0u]));
  if (!(m > 1.0e-12)) {
    atomicStore(&grid[b + 1u], 0u);
    atomicStore(&grid[b + 2u], 0u);
    atomicStore(&grid[b + 3u], 0u);
    atomicStore(&grid[b + 4u], bitcast<u32>(mp.fsi1.w));
    atomicStore(&grid[b + 5u], 0u);
    return;
  }

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);

  let p_vec = vec3<f32>(
    bitcast<f32>(atomicLoad(&grid[b + 1u])),
    bitcast<f32>(atomicLoad(&grid[b + 2u])),
    bitcast<f32>(atomicLoad(&grid[b + 3u]))
  );
  var v = p_vec / m;
  if (!(abs(v.x) < 1.0e6 && abs(v.y) < 1.0e6 && abs(v.z) < 1.0e6)) {
    v = vec3<f32>(0.0);
  }

  // Exact First-Law conservative multi-material Fourier equilibrium temperature:
  // t_node = 300 + sum(w * m * cp * cond_frac * (T - 300)) / sum(w * m * cp * cond_frac)
  let mcp_c = bitcast<f32>(atomicLoad(&grid[b + 5u]));
  if (mcp_c > 1.0e-12) {
    let eth_c = bitcast<f32>(atomicLoad(&grid[b + 4u]));
    let t_node = clamp(300.0 + (eth_c / mcp_c), 1.9, 3.0e9);
    atomicStore(&grid[b + 4u], bitcast<u32>(t_node));
    atomicStore(&grid[b + 5u], 1u);
  } else {
    atomicStore(&grid[b + 4u], bitcast<u32>(mp.fsi1.w));
    atomicStore(&grid[b + 5u], 0u);
  }

  let is_pinned = atomicLoad(&grid[b + 6u]) > 0u;
  if (is_pinned) {
    atomicStore(&grid[b + 1u], 0u);
    atomicStore(&grid[b + 2u], 0u);
    atomicStore(&grid[b + 3u], 0u);
    return;
  }

  let dt = mp.origin_dt.w;
  v.y += mp.spacing_g.w * dt;
  let drag = exp(-max(0.0, mp.scale_fric.w) * dt);
  v *= drag;

  // Unilateral physical floor & outer wall contact with real Coulomb friction
  let y_world = mp.origin_dt.y + f32(iy) * mp.spacing_g.y;
  let mu = max(0.0, mp.scale_fric.z);
  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {
    let dv_n = -v.y;
    v.y = 0.0;
    let vt = vec2<f32>(v.x, v.z);
    let vt_len = length(vt);
    if (vt_len > 1.0e-5) {
      let scale_t = max(0.0, 1.0 - mu * dv_n / vt_len);
      v.x *= scale_t;
      v.z *= scale_t;
    }
  }
  if (iy >= ny - 2u && v.y > 0.0) { v.y = 0.0; }
  if (ix <= 1u && v.x < 0.0) { v.x = 0.0; }
  if (ix >= nx - 2u && v.x > 0.0) { v.x = 0.0; }
  if (iz <= 1u && v.z < 0.0) { v.z = 0.0; }
  if (iz >= nz - 2u && v.z > 0.0) { v.z = 0.0; }

  // Generic analytic cylindrical containment cavity wall (when obs0.z > 0.0 and y_world < obs0.w)
  if (mp.obs0.z > 0.0 && y_world < mp.obs0.w) {
    let x_world = mp.origin_dt.x + f32(ix) * mp.spacing_g.x;
    let z_world = mp.origin_dt.z + f32(iz) * mp.spacing_g.z;
    let rxz = vec2<f32>(x_world - mp.obs0.x, z_world - mp.obs0.y);
    let r_len = length(rxz);
    let dx_h = max(mp.spacing_g.x, mp.spacing_g.z);
    if (r_len >= mp.obs0.z && r_len <= mp.obs0.z + 1.8 * dx_h) {
      let nr = rxz / max(1.0e-5, r_len);
      let v_rad = v.x * nr.x + v.z * nr.y;
      if (v_rad > 0.0) {
        v.x -= nr.x * v_rad;
        v.z -= nr.y * v_rad;
        let vt_y = v.y;
        let vt_t = -v.x * nr.y + v.z * nr.x;
        let vt_len = length(vec2<f32>(vt_y, vt_t));
        if (vt_len > 1.0e-5) {
          let scale_t = max(0.0, 1.0 - mu * v_rad / vt_len);
          v.y *= scale_t;
          let vt_new = vt_t * scale_t;
          let vr_new = v.x * nr.x + v.z * nr.y;
          v.x = vr_new * nr.x - vt_new * nr.y;
          v.z = vr_new * nr.y + vt_new * nr.x;
        }
      }
    }
  }

  // CFL anti-tunneling speed guard (0.45 * dx_min / dt_sub)
  let dx_min = min(mp.spacing_g.x, min(mp.spacing_g.y, mp.spacing_g.z));
  let v_cap = min(65.0, 0.45 * dx_min / max(1.0e-6, dt));
  let spd = length(v);
  if (spd > v_cap) {
    v = v * (v_cap / spd);
  }

  atomicStore(&grid[b + 1u], bitcast<u32>(v.x));
  atomicStore(&grid[b + 2u], bitcast<u32>(v.y));
  atomicStore(&grid[b + 3u], bitcast<u32>(v.z));
}
`,yt=`
${S}
${N}
${ht}

struct RigidBodyStateCouple {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo: vec4<f32>,
  diag: vec4<f32>,
};

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<uniform> sgrid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read_write> grid: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read> solid_voxels: array<UnifiedSolidVoxel>;
@group(0) @binding(4) var<storage, read> rigid_bodies: array<RigidBodyStateCouple>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;

fn mpm_cpl_atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e30)) { return; }
  var old_u = atomicLoad(ptr);
  for (var tries = 0u; tries < 512u; tries = tries + 1u) {
    let next_f = clamp(bitcast<f32>(old_u) + delta, -1.0e14, 1.0e14);
    let res = atomicCompareExchangeWeak(ptr, old_u, bitcast<u32>(next_f));
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

@compute @workgroup_size(64)
fn mpm_couple_rigid_voxels(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= mp.grid_dims.w) { return; }
  let b_off = idx * 8u;
  let m = bitcast<f32>(atomicLoad(&grid[b_off + 0u]));
  if (!(m > 1.0e-12)) { return; }
  if (atomicLoad(&grid[b_off + 6u]) > 0u) { return; }

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);
  let p_node = mp.origin_dt.xyz + vec3<f32>(
    f32(ix) * mp.spacing_g.x,
    f32(iy) * mp.spacing_g.y,
    f32(iz) * mp.spacing_g.z
  );

  let sfx = i32(floor((p_node.x - sgrid.origin_dt.x) / max(1.0e-4, sgrid.spacing_g.x)));
  let sfy = i32(floor((p_node.y - sgrid.origin_dt.y) / max(1.0e-4, sgrid.spacing_g.y)));
  let sfz = i32(floor((p_node.z - sgrid.origin_dt.z) / max(1.0e-4, sgrid.spacing_g.z)));
  if (sfx < 0 || sfy < 0 || sfz < 0 || sfx >= i32(sgrid.dims.x) || sfy >= i32(sgrid.dims.y) || sfz >= i32(sgrid.dims.z)) {
    return;
  }
  let sidx = (u32(sfz) * sgrid.dims.y + u32(sfy)) * sgrid.dims.x + u32(sfx);
  if (sidx >= arrayLength(&solid_voxels)) { return; }
  let sv = solid_voxels[sidx];
  if (sv.occ_ids.x < 0.5 || sv.occ_ids.y < 0.0) { return; }

  let bcnt = u32(max(0.0, round(mp.interact1.z)));
  let bi = u32(round(sv.occ_ids.y));
  if (bi >= bcnt || bi >= arrayLength(&rigid_bodies)) { return; }
  let rb = rigid_bodies[bi];
  if (rb.thermo.y < 0.05) { return; }

  let dt = max(1.0e-5, mp.origin_dt.w);
  let n_sub = max(1.0, f32(max(1u, mp.spawn_cfg.y)));
  let dt_frame = dt * n_sub;

  let v_old = vec3<f32>(
    bitcast<f32>(atomicLoad(&grid[b_off + 1u])),
    bitcast<f32>(atomicLoad(&grid[b_off + 2u])),
    bitcast<f32>(atomicLoad(&grid[b_off + 3u]))
  );
  let v_solid = sv.vel_t.xyz;
  let n_len = length(sv.surf_n.xyz);
  let n_out = select(vec3<f32>(0.0, 1.0, 0.0), sv.surf_n.xyz / n_len, n_len > 1.0e-4);

  let v_rel = v_old - v_solid;
  let vn = dot(v_rel, n_out);
  var v_new = v_old;
  if (vn < 0.0) {
    // Impenetrable unilateral solid wall bounce + viscous molten boundary shear coupling
    let vt = v_rel - n_out * vn;
    v_new = v_old - n_out * vn - vt * min(0.45, 22.0 * dt);
  } else {
    // Viscous molten drag inside solid-fluid interface layer
    v_new = v_old - v_rel * min(0.25, 10.0 * dt);
  }
  atomicStore(&grid[b_off + 1u], bitcast<u32>(v_new.x));
  atomicStore(&grid[b_off + 2u], bitcast<u32>(v_new.y));
  atomicStore(&grid[b_off + 3u], bitcast<u32>(v_new.z));

  // Exact Newton's 3rd Law reaction force & torque onto dynamic intact rigid body
  let woff = bi * 8u;
  if (rb.pos_m.w > 0.0 && rb.info.w < 0.5) {
    let dp_mpm = m * (v_new - v_old);
    let f_imp = -dp_mpm / dt_frame;
    let f_react = clamp(f_imp, vec3<f32>(-1.2e4), vec3<f32>(1.2e4));
    let r_rel = p_node - rb.pos_m.xyz;
    let tau_react = clamp(cross(r_rel, f_react), vec3<f32>(-1.2e4), vec3<f32>(1.2e4));
    mpm_cpl_atomic_add_f32(&wrenches[woff + 0u], f_react.x);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 1u], f_react.y);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 2u], f_react.z);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 3u], tau_react.x);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 4u], tau_react.y);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 5u], tau_react.z);
  }

  // Conservative two-way Fourier thermal conduction between molten MPM node and rigid solid body
  if (atomicLoad(&grid[b_off + 5u]) > 0u) {
    let t_mpm = bitcast<f32>(atomicLoad(&grid[b_off + 4u]));
    let t_solid = sv.vel_t.w;
    let q_to_rigid = clamp((240.0 * m * (t_mpm - t_solid)) / n_sub, -2.5e5, 2.5e5);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 6u], q_to_rigid);
    let t_blend = clamp(mix(t_mpm, t_solid, min(0.15, 2.0 * dt)), 1.9, 10000.0);
    atomicStore(&grid[b_off + 4u], bitcast<u32>(t_blend));
  }
}
`,bt=`
${w}
${S}
${v}
${ht}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read_write> grid: array<atomic<u32>>;
@group(0) @binding(5) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(6) var<storage, read> fluid_cells: array<UnifiedFluidCell>;

fn fluid_p2g_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * fgrid.dims.y + iy) * fgrid.dims.x + ix;
}

// Universal 3D GPU Fluid-Structure Pressure-Gradient + Aerodynamic Drag FSI Acceleration (ZERO role bits!).
// Computes a_fsi = (-grad_open(P) * V_geom + 0.5 * Cd * rho_f * |u_f - v| * (u_f - v) * A_proj) / m_p
// strictly across OPEN FVM fluid faces (aux.x >= 0.05) — sealed solid shells (aux.x < 0.05) transmit zero force!
fn fluid_pressure_fsi_accel(pos: vec3<f32>, vel: vec3<f32>, mass: f32, vol0: f32, r_vis: f32, melt_f: f32) -> vec3<f32> {
  if (mp.counts.z == 0u || arrayLength(&fluid_cells) < fgrid.dims.w) {
    return vec3<f32>(0.0);
  }
  let fx_f = (pos.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x);
  let fy_f = (pos.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y);
  let fz_f = (pos.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z);
  let fnx = fgrid.dims.x;
  let fny = fgrid.dims.y;
  let fnz = fgrid.dims.z;
  if (fx_f < 0.0 || fy_f < 0.0 || fz_f < 0.0 || fx_f >= f32(fnx) || fy_f >= f32(fny) || fz_f >= f32(fnz)) {
    return vec3<f32>(0.0);
  }
  let ix = min(fnx - 1u, u32(floor(fx_f)));
  let iy = min(fny - 1u, u32(floor(fy_f)));
  let iz = min(fnz - 1u, u32(floor(fz_f)));
  let fc = fluid_cells[fluid_p2g_idx(ix, iy, iz)];
  let fdx = max(1.0e-4, fgrid.spacing_g.x);
  let fdy = max(1.0e-4, fgrid.spacing_g.y);
  let fdz = max(1.0e-4, fgrid.spacing_g.z);

  // Sample the particle's own lower boundary (pos.y - r_vis) so solid bodies resting directly atop
  // a ruptured shell interface (open_bot >= 0.02) experience the true surface pressure jump across the breach,
  // while remaining identically 0.0 when the underlying shell is intact (open_bot < 0.02)!
  let fy_bot = (pos.y - r_vis - fgrid.origin_dt.y) / fdy;
  let iy_bot = u32(clamp(i32(floor(fy_bot)), 0, i32(fny) - 1));
  let fc_bot = fluid_cells[fluid_p2g_idx(ix, iy_bot, iz)];
  let open_c = clamp(fc.aux.x, 0.0, 1.0);
  let open_b = clamp(fc_bot.aux.x, 0.0, 1.0);
  if (open_c < 0.02 && open_b < 0.02) {
    return vec3<f32>(0.0);
  }
  let open_eff = select(open_c, max(open_c, open_b), iy_bot != iy && open_b >= 0.02);
  let open_w = smoothstep(0.02, 0.25, open_eff);
  let p_c = fc.prim.x;

  // Strictly open-face pressure gradient (Neumann dP/dn = 0 at sealed solid walls with aux.x < 0.02!)
  let iy_h = select(iy, iy_bot, iy_bot < iy && open_b >= 0.02);
  let p_h = select(p_c, fc_bot.prim.x, iy_bot < iy && open_b >= 0.02);
  var p_xm = p_h; var s_x = 0.0;
  var p_xp = p_h;
  if (ix > 0u) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix - 1u, iy_h, iz)];
    if (c_nb.aux.x >= 0.02) { p_xm = c_nb.prim.x; s_x += fdx; }
  }
  if (ix + 1u < fnx) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix + 1u, iy_h, iz)];
    if (c_nb.aux.x >= 0.02) { p_xp = c_nb.prim.x; s_x += fdx; }
  }
  var p_ym = p_c; var s_y = 0.0;
  var p_yp = p_c;
  if (iy_bot < iy && open_b >= 0.02) {
    // Particle bottom face straddles a lower cell: evaluate exact lower pressure across open throat!
    // Only sample beneath a ruptured thin-shell barrier cell (fc_bot.prim.w < 0.5) with matching distance s_y!
    p_ym = fc_bot.prim.x;
    s_y += fdy;
    if (iy_bot > 0u && fc_bot.prim.w < 0.5) {
      let c_sub = fluid_cells[fluid_p2g_idx(ix, iy_bot - 1u, iz)];
      if (c_sub.aux.x >= 0.02 && c_sub.prim.x > p_ym) {
        p_ym = c_sub.prim.x;
        s_y += fdy;
      }
    }
  } else if (iy > 0u) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy - 1u, iz)];
    if (c_nb.aux.x >= 0.02) { p_ym = c_nb.prim.x; s_y += fdy; }
  }
  if (iy + 1u < fny) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy + 1u, iz)];
    if (c_nb.aux.x >= 0.02) { p_yp = c_nb.prim.x; s_y += fdy; }
  }
  var p_zm = p_c; var s_z = 0.0;
  var p_zp = p_c;
  if (iz > 0u) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy, iz - 1u)];
    if (c_nb.aux.x >= 0.02) { p_zm = c_nb.prim.x; s_z += fdz; }
  }
  if (iz + 1u < fnz) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy, iz + 1u)];
    if (c_nb.aux.x >= 0.02) { p_zp = c_nb.prim.x; s_z += fdz; }
  }

  let grad_p = vec3<f32>(
    select(0.0, (p_xp - p_xm) / s_x, s_x > 1.0e-4),
    select(0.0, (p_yp - p_ym) / s_y, s_y > 1.0e-4),
    select(0.0, (p_zp - p_zm) / s_z, s_z > 1.0e-4)
  );

  // Pure continuum Archimedes/pressure-gradient volume integral F_press = -grad(P) * vol0.
  // In an identical-phase molten salt bath (eos_mode == 2), once a salt parcel melts (melt_f >= 0.20)
  // it belongs to the same incompressible liquid phase as the FVM bath and settles under gravity without
  // double-counting self-pressure or counter-current cover-gas jet drag!
  let eos_mode_fsi = u32(round(fgrid.mode_p.x));
  if (eos_mode_fsi == 2u && melt_f >= 0.20) {
    return vec3<f32>(0.0);
  }
  let a_press = (-grad_p * (vol0 * open_w)) / max(1.0e-4, mass);

  // Pure compressible bluff-body Rayleigh-Pitot jet impingement + quadratic drag along live 3D FVM relative velocity:
  // identically 0 in quiescent/hydrostatic pressurized fluid (v_rel == 0 -> jet_fac == 0); compressible gas/vapor
  // stagnation overpressure (P - P_amb)*jet_fac applies strictly to compressible gas/steam (eos_mode != 2)!
  var fc_jet = fc;
  if (iy_bot < iy && open_b >= 0.02 && fc_bot.prim.x > fc.prim.x) {
    fc_jet = fc_bot;
  }
  let rho_f = max(0.02, fc_jet.cons0.x);
  let u_f = fc_jet.cons0.yzw / rho_f;
  let v_rel = u_f - vel;
  let v_rel_len = length(v_rel);
  let cd = max(0.0, mp.fsi0.x);
  let p_amb = max(1000.0, fgrid.mode_p.y);
  let jet_fac = select(0.0, 1.0 - exp(-v_rel_len / 28.0), eos_mode_fsi != 2u);
  let dp_stag = max(0.0, fc_jet.prim.x - p_amb) * jet_fac + 0.5 * cd * rho_f * v_rel_len * v_rel_len;
  let u_rel_dir = select(vec3<f32>(0.0), v_rel / max(1.0e-5, v_rel_len), v_rel_len > 1.0e-3);
  let area_p = max(3.14159265 * r_vis * r_vis, pow(max(1.0e-7, vol0), 0.6666667));
  let a_drag = (u_rel_dir * (dp_stag * area_p * open_w)) / max(1.0e-4, mass);

  let a_tot = a_press + a_drag;
  let a_cap = max(10.0, mp.fsi0.y);
  let a_len = length(a_tot);
  return select(a_tot, a_tot * (a_cap / a_len), a_len > a_cap);
}

fn atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e30)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e34)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

fn mat3_det(m: mat3x3<f32>) -> f32 {
  return dot(m[0], cross(m[1], m[2]));
}

fn bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f;
  let b = f - 1.0;
  let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

@compute @workgroup_size(64)
fn mpm_p2g(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  // Vaporized gas/plasma puffs (c0_mf.w > 1.5 or flags & 32u) disperse freely without solid/liquid MPM grid stress!
  if (p.c0_mf.w > 1.5 || (mt.flags & 32u) != 0u) { return; }
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let rho0 = max(100.0, mat.mech.x);
  let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z);
  let cp_mat = max(120.0, mat.thermo.z);
  let k_th = max(0.1, mat.thermo.w);
  let dt = mp.origin_dt.w;

  let dx = mp.spacing_g.x;
  let dy = mp.spacing_g.y;
  let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));

  // Explicit acoustic-CFL modulus bound preserving relative Gate 1-2 stiffness hierarchy
  let m_mat = k_mat + 1.3333333 * g_mat;
  let m_cfl = 0.14 * rho0 * (dx_min / max(1.0e-5, dt)) * (dx_min / max(1.0e-5, dt));
  let stiff_scale = min(1.0, m_cfl / max(1.0e5, m_mat));
  let k_num = k_mat * stiff_scale;
  let g_num = g_mat * stiff_scale;

  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  let vol0 = max(1.0e-7, p.vel_v0.w);

  let F = mat3x3<f32>(p.f0_j.xyz, p.f1_ep.xyz, p.f2_r.xyz);
  let C = mat3x3<f32>(p.c0_mf.xyz, p.c1_dm.xyz, p.c2_t.xyz);
  let J = clamp(mat3_det(F), 0.35, 3.0);

  // Rotation-invariant Kirchhoff stress tensor tau = P * F^T
  let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
  let k_vol = select(k_num * intact_tens, k_num * mix(1.0, 0.45, melt_f), J < 1.0);
  let p_iso = k_vol * (J - 1.0) * J;

  let g_eff = g_num * intact_tens;
  let B = F * transpose(F);
  let j_m23 = pow(J, -2.0 / 3.0);
  let tr_b_iso = (B[0].x + B[1].y + B[2].z) * j_m23;
  let iso_diag = tr_b_iso * (1.0 / 3.0);

  let mu_visc = melt_f * min(k_num * dt * 0.25, 2.5e3);
  let sym_c0 = vec3<f32>(2.0 * C[0].x, C[0].y + C[1].x, C[0].z + C[2].x);
  let sym_c1 = vec3<f32>(C[1].x + C[0].y, 2.0 * C[1].y, C[1].z + C[2].y);
  let sym_c2 = vec3<f32>(C[2].x + C[0].z, C[2].y + C[1].z, 2.0 * C[2].z);

  let tau0 = vec3<f32>(
    p_iso + g_eff * (B[0].x * j_m23 - iso_diag) + mu_visc * sym_c0.x,
    g_eff * (B[0].y * j_m23) + mu_visc * sym_c0.y,
    g_eff * (B[0].z * j_m23) + mu_visc * sym_c0.z
  );
  let tau1 = vec3<f32>(
    g_eff * (B[1].x * j_m23) + mu_visc * sym_c1.x,
    p_iso + g_eff * (B[1].y * j_m23 - iso_diag) + mu_visc * sym_c1.y,
    g_eff * (B[1].z * j_m23) + mu_visc * sym_c1.z
  );
  let tau2 = vec3<f32>(
    g_eff * (B[2].x * j_m23) + mu_visc * sym_c2.x,
    g_eff * (B[2].y * j_m23) + mu_visc * sym_c2.y,
    p_iso + g_eff * (B[2].z * j_m23 - iso_diag) + mu_visc * sym_c2.z
  );
  let tau = mat3x3<f32>(tau0, tau1, tau2);

  // Universal 3D GPU FVM fluid-pressure gradient & aerodynamic steam-jet FSI acceleration (ZERO role bits!)
  let is_pinned_pre = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);
  var ext_dv = vec3<f32>(0.0);
  if (!is_pinned_pre && mp.counts.z > 0u) {
    let a_fsi = fluid_pressure_fsi_accel(p.pos_m.xyz, p.vel_v0.xyz, mass, vol0, max(0.02, p.f2_r.w), melt_f);
    ext_dv = a_fsi * dt;
  }

  let v_eff = p.vel_v0.xyz + ext_dv;

  // Grid mapping & quadratic B-spline weights (exact 1.1..n-2.1 parity with G2P & advection!)
  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let gx_raw = (p.pos_m.x - mp.origin_dt.x) / dx;
  let gy_raw = (p.pos_m.y - mp.origin_dt.y) / dy;
  let gz_raw = (p.pos_m.z - mp.origin_dt.z) / dz;
  // Free-flying molten/fractured ballistic droplets outside the crisp core MPM grid integrate seamlessly
  // in mpm_g2p without piling up onto the grid boundary!
  if ((melt_f >= 0.45 || dmg >= 0.65) && (gx_raw < 1.15 || gx_raw > f32(nx) - 2.15 || gy_raw > f32(ny) - 2.15 || gz_raw < 1.15 || gz_raw > f32(nz) - 2.15)) {
    return;
  }
  let gx = clamp(gx_raw, 1.1, f32(nx) - 2.1);
  let gy = clamp(gy_raw, 1.1, f32(ny) - 2.1);
  let gz = clamp(gz_raw, 1.1, f32(nz) - 2.1);
  let bx = i32(floor(gx - 0.5));
  let by = i32(floor(gy - 0.5));
  let bz = i32(floor(gz - 0.5));
  let fx = gx - f32(bx);
  let fy = gy - f32(by);
  let fz = gz - f32(bz);
  let wx = bspline_w(fx);
  let wy = bspline_w(fy);
  let wz = bspline_w(fz);

  let inv_d_scale = vec3<f32>(4.0 / (dx * dx), 4.0 / (dy * dy), 4.0 / (dz * dz));
  let alpha_th = k_th / (rho0 * cp_mat);
  let cond_frac = clamp(alpha_th * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
  // First-Law conservative multi-material thermal conduction weight: m * cp * cond_frac
  let mcp_cond = mass * cp_mat * cond_frac;
  let dt_temp = clamp(p.c2_t.w - 300.0, -299.0, 9500.0);
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);

  for (var a = 0; a < 3; a = a + 1) {
    let ix = u32(clamp(bx + a, 0, i32(nx) - 1));
    let wa = wx[a];
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let iy = u32(clamp(by + b_i, 0, i32(ny) - 1));
      let wab = wa * wy[b_i];
      for (var c = 0; c < 3; c = c + 1) {
        let iz = u32(clamp(bz + c, 0, i32(nz) - 1));
        let w = wab * wz[c];
        if (w <= 1.0e-7) { continue; }
        let dpos = vec3<f32>((f32(a) - fx) * dx, (f32(b_i) - fy) * dy, (f32(c) - fz) * dz);
        let dpos_d = dpos * inv_d_scale;
        let stress_imp = -(dt * vol0) * (tau * dpos_d);
        let affine_p = mass * (v_eff + C * dpos) + stress_imp;

        let n_idx = ((iz * ny + iy) * nx + ix) * 8u;
        atomic_add_f32(&grid[n_idx + 0u], w * mass);
        atomic_add_f32(&grid[n_idx + 1u], w * affine_p.x);
        atomic_add_f32(&grid[n_idx + 2u], w * affine_p.y);
        atomic_add_f32(&grid[n_idx + 3u], w * affine_p.z);
        if (mcp_cond > 1.0e-12) {
          atomic_add_f32(&grid[n_idx + 4u], w * mcp_cond * dt_temp);
          atomic_add_f32(&grid[n_idx + 5u], w * mcp_cond);
        }
        if (is_pinned_solid && a == 1 && b_i == 1 && c == 1) {
          atomicMax(&grid[n_idx + 6u], 1u);
        }
      }
    }
  }
}
`,xt=`
${w}
${S}
${b}
${v}
${ht}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read> grid: array<u32>;
@group(0) @binding(4) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(5) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(6) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(7) var<storage, read> neutron_cells: array<UnifiedNeutronCell>;
@group(0) @binding(8) var<uniform> plasma_exhaust: vec4<f32>;

fn mat3_det(m: mat3x3<f32>) -> f32 {
  return dot(m[0], cross(m[1], m[2]));
}

fn mat3_frob_norm(m: mat3x3<f32>) -> f32 {
  return sqrt(max(1.0e-12, dot(m[0], m[0]) + dot(m[1], m[1]) + dot(m[2], m[2])));
}

fn mat3_polar_rot(f: mat3x3<f32>) -> mat3x3<f32> {
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  var r = f;
  let d0 = mat3_det(r);
  if (!(abs(d0) > 1.0e-6)) { return eye; }
  // Enforce proper rotation SO(3) (det > 0) even if extreme shear briefly inverted F_trial
  if (d0 < 0.0) {
    r = mat3x3<f32>(-r[0], r[1], r[2]);
  }
  let s0 = 1.0 / max(0.15, pow(abs(d0), 1.0 / 3.0));
  r = mat3x3<f32>(r[0] * s0, r[1] * s0, r[2] * s0);
  // 6 Higham Frobenius-scaled Newton-Schulz iterations
  for (var it = 0u; it < 6u; it = it + 1u) {
    let c0 = cross(r[1], r[2]);
    let c1 = cross(r[2], r[0]);
    let c2 = cross(r[0], r[1]);
    let d = dot(r[0], c0);
    if (!(abs(d) > 1.0e-6)) { return eye; }
    let inv_d = 1.0 / d;
    let ri_t = mat3x3<f32>(c0 * inv_d, c1 * inv_d, c2 * inv_d);
    let gamma = clamp(sqrt(mat3_frob_norm(ri_t) / mat3_frob_norm(r)), 0.25, 4.0);
    let inv_g = 1.0 / gamma;
    r = mat3x3<f32>(
      0.5 * (gamma * r[0] + inv_g * ri_t[0]),
      0.5 * (gamma * r[1] + inv_g * ri_t[1]),
      0.5 * (gamma * r[2] + inv_g * ri_t[2])
    );
  }
  if (mat3_det(r) > 0.25) { return r; }
  return eye;
}

fn bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f;
  let b = f - 1.0;
  let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

fn fluid_cell_index(wp: vec3<f32>) -> u32 {
  let fx = i32(floor((wp.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x)));
  let fy = i32(floor((wp.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y)));
  let fz = i32(floor((wp.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z)));
  let ix = u32(clamp(fx, 0, i32(fgrid.dims.x) - 1));
  let iy = u32(clamp(fy, 0, i32(fgrid.dims.y) - 1));
  let iz = u32(clamp(fz, 0, i32(fgrid.dims.z) - 1));
  return (iz * fgrid.dims.y + iy) * fgrid.dims.x + ix;
}

@compute @workgroup_size(64)
fn mpm_g2p(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  var p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];
  let rho0 = max(100.0, mat.mech.x);
  // Dispersing vaporized gas/plasma puffs (c0_mf.w > 1.5 or flags & 32u): buoyant advection with blast wind & density-invariant evaporation!
  if (p.c0_mf.w > 1.5 || (mt.flags & 32u) != 0u) {
    let dt_v = mp.origin_dt.w;
    var v_vap = p.vel_v0.xyz;
    v_vap.y += 12.0 * dt_v;
    var t_vap_src = p.c2_t.w;
    if (mp.counts.z > 0u) {
      let vfx = i32(floor((p.pos_m.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x)));
      let vfy = i32(floor((p.pos_m.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y)));
      let vfz = i32(floor((p.pos_m.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z)));
      if (vfx >= 0 && vfy >= 0 && vfz >= 0 && vfx < i32(fgrid.dims.x) && vfy < i32(fgrid.dims.y) && vfz < i32(fgrid.dims.z)) {
        let fc_v = fluid_cells[(u32(vfz) * fgrid.dims.y + u32(vfy)) * fgrid.dims.x + u32(vfx)];
        if (fc_v.prim.w > 0.5) {
          let u_fl_v = fc_v.cons0.yzw / max(0.05, fc_v.cons0.x);
          v_vap = mix(v_vap, clamp(u_fl_v, vec3<f32>(-45.0), vec3<f32>(45.0)), clamp(dt_v * 6.0, 0.0, 0.45));
          if (fc_v.prim.y > t_vap_src) {
            t_vap_src = mix(t_vap_src, fc_v.prim.y, clamp(dt_v * 6.0, 0.0, 0.45));
          }
        }
      }
    }
    let torch_hit = (u32(round(mp.interact0.w)) == 2u) && (length(p.pos_m.xyz - mp.interact0.xyz) <= max(0.1, mp.interact1.y) * 1.45);
    if (torch_hit && mp.interact1.x > 0.0) {
      let cp_vap = max(120.0, mat.thermo.z);
      t_vap_src = clamp(t_vap_src + (mp.interact1.x / max(0.05, mass * cp_vap)) * dt_v, 1.9, 3.0e9);
    }
    let pos_v = p.pos_m.xyz + v_vap * dt_v;
    let is_hot_plasma = (t_vap_src > 3500.0) || torch_hit;
    let t_vap = select(max(300.0, t_vap_src * exp(-2.5 * dt_v)), clamp(t_vap_src * exp(-0.18 * dt_v), 3500.0, 3.0e9), is_hot_plasma);
    let m_init_est = rho0 * max(1.0e-7, p.vel_v0.w);
    let m_cut = max(0.015, 0.03 * m_init_est);
    let m_next = select(mass * exp(-6.0 * dt_v), mass * exp(-0.25 * dt_v), is_hot_plasma);
    let m_final = select(m_next, 0.0, !is_hot_plasma && (m_next < m_cut || t_vap < 450.0));
    p.pos_m = vec4<f32>(pos_v, m_final);
    p.vel_v0 = vec4<f32>(v_vap, p.vel_v0.w);
    p.c2_t = vec4<f32>(0.0, 0.0, 0.0, t_vap);
    particles[pi] = p;
    return;
  }

  let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z);
  let sig_y0 = max(1.0e5, mat.mech.w);
  let t_melt = max(250.0, mat.thermo.x);
  let t_boil = max(t_melt + 100.0, mat.thermo.y);
  let cp_mat = max(120.0, mat.thermo.z);
  let k_th = max(0.1, mat.thermo.w);
  let dh_fus = max(2.0e4, mat.phase.x);
  let dh_vap = max(2.0e5, mat.phase.y);

  let dt = mp.origin_dt.w;
  let dx = mp.spacing_g.x;
  let dy = mp.spacing_g.y;
  let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let gx_raw = (p.pos_m.x - mp.origin_dt.x) / dx;
  let gy_raw = (p.pos_m.y - mp.origin_dt.y) / dy;
  let gz_raw = (p.pos_m.z - mp.origin_dt.z) / dz;
  let is_free_ballistic_out = (p.c0_mf.w >= 0.45 || p.c1_dm.w >= 0.65)
    && (gx_raw < 1.15 || gx_raw > f32(nx) - 2.15 || gy_raw > f32(ny) - 2.15 || gz_raw < 1.15 || gz_raw > f32(nz) - 2.15);
  let gx = clamp(gx_raw, 1.1, f32(nx) - 2.1);
  let gy = clamp(gy_raw, 1.1, f32(ny) - 2.1);
  let gz = clamp(gz_raw, 1.1, f32(nz) - 2.1);
  let bx = i32(floor(gx - 0.5));
  let by = i32(floor(gy - 0.5));
  let bz = i32(floor(gz - 0.5));
  let fx = gx - f32(bx);
  let fy = gy - f32(by);
  let fz = gz - f32(bz);
  let wx = bspline_w(fx);
  let wy = bspline_w(fy);
  let wz = bspline_w(fz);
  let inv_d_scale = vec3<f32>(4.0 / (dx * dx), 4.0 / (dy * dy), 4.0 / (dz * dz));

  var v_new = vec3<f32>(0.0);
  var c0 = vec3<f32>(0.0);
  var c1 = vec3<f32>(0.0);
  var c2 = vec3<f32>(0.0);
  var t_grid_sum = 0.0;
  var t_w_sum = 0.0;

  let is_rubble_ballistic = is_free_ballistic_out && (p.c1_dm.w >= 0.65) && (p.c0_mf.w < 0.45);
  var omega_r = select(vec3<f32>(0.0), p.c0_mf.xyz, is_rubble_ballistic);

  if (is_free_ballistic_out) {
    // Seamless unbounded GPU ballistic flight outside the crisp MPM core grid (ZERO invisible box wall!):
    // exact gravity, aerodynamic drag, 3D tumbling spin for solid structural rubble, and unilateral floor contact!
    v_new = p.vel_v0.xyz;
    v_new.y += mp.spacing_g.w * dt;
    v_new *= exp(-max(0.0, mp.scale_fric.w) * dt);
    let spd_b = length(v_new);
    let spd_cap = select(65.0, 160.0, is_rubble_ballistic);
    if (spd_b > spd_cap) { v_new *= (spd_cap / spd_b); }
  } else {
    for (var a = 0; a < 3; a = a + 1) {
      let ix = u32(clamp(bx + a, 0, i32(nx) - 1));
      let wa = wx[a];
      for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
        let iy = u32(clamp(by + b_i, 0, i32(ny) - 1));
        let wab = wa * wy[b_i];
        for (var c = 0; c < 3; c = c + 1) {
          let iz = u32(clamp(bz + c, 0, i32(nz) - 1));
          let w = wab * wz[c];
          if (w <= 1.0e-7) { continue; }
          let n_idx = ((iz * ny + iy) * nx + ix) * 8u;
          let vn = vec3<f32>(
            bitcast<f32>(grid[n_idx + 1u]),
            bitcast<f32>(grid[n_idx + 2u]),
            bitcast<f32>(grid[n_idx + 3u])
          );
          v_new += w * vn;
          let dpos = vec3<f32>((f32(a) - fx) * dx, (f32(b_i) - fy) * dy, (f32(c) - fz) * dz);
          let dd = dpos * inv_d_scale * w;
          c0 += vn * dd.x;
          c1 += vn * dd.y;
          c2 += vn * dd.z;
          if (grid[n_idx + 5u] > 0u) {
            t_grid_sum += w * bitcast<f32>(grid[n_idx + 4u]);
            t_w_sum += w;
          }
        }
      }
    }
  }

  var t_p = max(1.9, p.c2_t.w);
  var phase_f = clamp(p.c0_mf.w, 0.0, 2.0);
  var melt_f = clamp(phase_f, 0.0, 1.0);
  var dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  var eq_pl = max(0.0, p.f1_ep.w);

  // ---- 1. Exact Energy-Conserving 3-Phase Stefan Enthalpy (Solid -> Liquid -> Vapor) ----
  let h_sol = cp_mat * t_melt;
  let h_liq = h_sol + dh_fus;
  let h_boil_lo = cp_mat * t_boil + dh_fus;
  let h_vap_hi = h_boil_lo + dh_vap;
  var h_cur = cp_mat * t_p + melt_f * dh_fus + max(0.0, phase_f - 1.0) * dh_vap;
  var dh_total = 0.0;

  // 1a. Exact First-Law conservative multi-material grid Fourier contact heat conduction
  if (t_w_sum > 1.0e-4) {
    let t_grid = t_grid_sum / t_w_sum;
    let alpha_th = k_th / (rho0 * cp_mat);
    let cond_frac = clamp(alpha_th * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
    dh_total += cp_mat * (t_grid - t_p) * cond_frac;
  }

  // 1b. Gate 1-2 fissile material nuclear fission + GPU fission-product decay heat (ZERO role bits or host decay hacks!)
  let is_fissile_mat = (mat.nuc.w > 1.0e-28 || mat.nuc.y > 1.0e-28);
  if (is_fissile_mat && mp.counts.w > 0u) {
    let nc = neutron_cells[fluid_cell_index(p.pos_m.xyz)];
    let q_fiss = max(0.0, nc.phi_p.z);
    // ANS-5.1 / Way-Wigner fission-product decay heat (~6.5% of recent fission inventory from GPU I-135 Bateman state)
    let e_fiss_j = select(3.20435e-11, mat.nuc2.z, mat.nuc2.z > 1.0e-12);
    let fiss_eq_i135 = max(0.0, nc.prec1.z) * (2.93e-5 / 0.0639);
    let q_decay_fp = fiss_eq_i135 * e_fiss_j * 0.065;
    let q_nuc = (q_fiss + q_decay_fp) * max(0.0, mp.heat1.x);
    dh_total += (q_nuc / rho0) * dt;
  }
  // Universal open-fluid convective heat exchange for immersed continuum bodies when fluid_cool_h_wm3k > 0
  if (mp.counts.z > 0u && mp.heat1.z > 0.0 && (mt.flags & 8u) == 0u) {
    let fc = fluid_cells[fluid_cell_index(p.pos_m.xyz)];
    if (fc.aux.x >= 0.05) {
      let t_fl = clamp(fc.prim.y, 1.9, 3500.0);
      let eos_mode = u32(round(fgrid.mode_p.x));
      let liq_f = select(
        select(1.0, clamp(fc.prim.z, 0.0, 1.0), eos_mode == 2u),
        1.0 - clamp(fc.prim.z, 0.0, 1.0),
        eos_mode == 0u
      );
      let h_cool_vol = max(0.0, mp.heat1.z) * max(0.03, 0.04 + 0.96 * liq_f);
      let h_sink = cp_mat * t_fl + select(select(0.0, dh_fus, t_fl > t_melt), liq_f * dh_fus, eos_mode == 2u);
      let dt_drive = select(t_fl - t_p, (h_sink - h_cur) / max(100.0, cp_mat), eos_mode == 2u);
      let raw_dh = (h_cool_vol * dt_drive / rho0) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    }
  }

  // 1b2. Open-air high-temperature fireball/plasma Stefan-Boltzmann radiative + supersonic convective heating
  //      onto immersed solid/molten MPM droplets (0 for water/molten-salt facilities or cool air <= 1400 K!)
  if (mp.counts.z > 0u && (mt.flags & 8u) == 0u) {
    let fbx = i32(floor((p.pos_m.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x)));
    let fby = i32(floor((p.pos_m.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y)));
    let fbz = i32(floor((p.pos_m.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z)));
    if (fbx >= 0 && fby >= 0 && fbz >= 0 && fbx < i32(fgrid.dims.x) && fby < i32(fgrid.dims.y) && fbz < i32(fgrid.dims.z)) {
      let fc_fb = fluid_cells[(u32(fbz) * fgrid.dims.y + u32(fby)) * fgrid.dims.x + u32(fbx)];
      let eos_mode_fb = u32(round(fgrid.mode_p.x));
      let rho_h2o_fb = max(0.0, fc_fb.cons0.x - fc_fb.cons1.z - fc_fb.cons1.w);
      let is_hot_plasma = (fc_fb.prim.w > 0.5) && (eos_mode_fb != 2u) && (rho_h2o_fb < 1.0) && (fc_fb.prim.y > max(t_p + 150.0, 1400.0));
      if (is_hot_plasma) {
        let t_fl = clamp(fc_fb.prim.y, 1400.0, 50000.0);
        let rho_fl = max(0.05, fc_fb.cons0.x);
        let u_fl = fc_fb.cons0.yzw / rho_fl;
        let v_rel_fb = length(u_fl - v_new);
        let h_conv_fb = 210.0 + clamp(0.018 * rho_fl * 1005.0 * max(0.0, v_rel_fb - 25.0), 0.0, 60000.0);
        let eps_fb = clamp((t_fl - 1400.0) / 4000.0, 0.05, 0.92);
        let q_surf_fb = h_conv_fb * (t_fl - t_p) + eps_fb * 5.670374419e-8 * (t_fl * t_fl * t_fl * t_fl - t_p * t_p * t_p * t_p);
        let r_drop = max(0.025, p.f2_r.w);
        let dh_fb_raw = (q_surf_fb * (3.0 / (rho0 * r_drop))) * dt;
        let dh_fb_cap = max(0.0, (cp_mat * t_fl + dh_fus + dh_vap) - (h_cur + dh_total));
        dh_total += clamp(dh_fb_raw, 0.0, min(dh_fb_cap, 2.5e7 * dt));
      }
    }
  }

  // 1c. External radiant / SOL / beam surface heat flux & unconditionally stable convective exchange (flags & 8u)
  if ((mt.flags & 8u) != 0u) {
    let thick = max(1.0e-3, mp.heat0.y);
    let q_plasma_wm2 = select(0.0, min(3.5e8, max(0.0, plasma_exhaust.x) / max(1.0, mp.heat1.y)), mp.heat1.y > 0.5);
    let q_in = max(max(0.0, mp.heat0.x), q_plasma_wm2);
    dh_total += (q_in / (rho0 * thick)) * dt;
    if (mp.heat1.w > 0.5 && mp.counts.z > 0u) {
      var sample_pos = p.pos_m.xyz + vec3<f32>(0.0, fgrid.spacing_g.y, 0.0);
      var fc = fluid_cells[fluid_cell_index(sample_pos)];
      // If +1*dy lands inside a 1-cell-thick solid shell barrier (e.g. fire-side lining beneath a boiler crown sheet),
      // step cleanly across the barrier to the open cooling fluid cell directly on its water side.
      if (fc.aux.x < 0.05) {
        sample_pos = p.pos_m.xyz + vec3<f32>(0.0, 2.0 * fgrid.spacing_g.y, 0.0);
        fc = fluid_cells[fluid_cell_index(sample_pos)];
      }
      let t_fl = clamp(fc.prim.y, 1.9, 2500.0);
      let eos_mode = u32(round(fgrid.mode_p.x));
      let liq_f = select(
        select(1.0, clamp(fc.prim.z, 0.0, 1.0), eos_mode == 2u),
        1.0 - clamp(fc.prim.z, 0.0, 1.0),
        eos_mode == 0u
      );
      // Match unifiedStructuralFsiGpu pressurized nucleate-boiling vs dry-steam natural-convection ratio (0.006)
      let h_conv = max(0.0, mp.heat0.z) * (0.006 + 0.994 * liq_f);
      let h_sink = cp_mat * t_fl + select(0.0, dh_fus, t_fl > t_melt);
      let raw_dh = (h_conv * (t_fl - t_p) / (rho0 * thick)) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    } else if (mp.heat0.z > 0.0) {
      let t_sink = max(1.9, mp.heat0.w);
      let h_sink = cp_mat * t_sink + select(0.0, dh_fus, t_sink > t_melt);
      let raw_dh = (mp.heat0.z * (t_sink - t_p) / (rho0 * thick)) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    }
  }

  // 1d. Universal Kirchhoff-Stefan-Boltzmann blackbody radiation cooling to ambient
  let t_amb = max(1.9, mp.fsi1.w);
  let r_char = max(0.04, p.f2_r.w);
  let q_rad = 0.72 * 5.670374419e-8 * (t_p * t_p * t_p * t_p - t_amb * t_amb * t_amb * t_amb);
  dh_total -= (q_rad / (rho0 * r_char * 4.0)) * dt;

  // 1e. Optional Interactive Torch (2), Cryo (3), & Grab (1) Tool Boundary Condition (0 = no-op on facilities!)
  let imode = u32(round(max(0.0, mp.interact0.w)));
  if (imode > 0u) {
    let to_tool = mp.interact0.xyz - p.pos_m.xyz;
    let dist_t = length(to_tool);
    let r_tool = max(0.25, mp.interact1.y);
    if (dist_t < r_tool) {
      let falloff = exp(-1.8 * (dist_t / r_tool) * (dist_t / r_tool));
      if (imode == 2u || imode == 3u) {
        let q_per_kg = (max(0.0, mp.interact1.x) / max(0.5, mass * 8.0)) * falloff;
        dh_total += select(-q_per_kg, q_per_kg, imode == 2u) * dt;
      } else if (imode == 1u) {
        v_new += clamp(to_tool * (18.0 * falloff) - v_new * (3.5 * falloff), vec3<f32>(-25.0), vec3<f32>(25.0)) * dt;
      }
    }
  }

  // ---- 2. Kinematics, Deformation Gradient F, SO(3) J2 Plasticity & Pugh/Pettifor Continuum Fracture ----
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);
  var F_new = mat3x3<f32>(p.f0_j.xyz, p.f1_ep.xyz, p.f2_r.xyz);
  var J_new = p.f0_j.w;

  if (is_pinned_solid) {
    v_new = vec3<f32>(0.0);
    c0 = vec3<f32>(0.0);
    c1 = vec3<f32>(0.0);
    c2 = vec3<f32>(0.0);
    F_new = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    J_new = 1.0;
  } else {
    // Advect position: intact solid blocks stay inside MPM domain, while free-flying molten/fractured
    // ballistic droplets fly unboundedly across the physical floor without hitting any invisible box wall!
    var pos_next = p.pos_m.xyz + v_new * dt;
    let margin = mp.spacing_g.xyz * 1.1;
    let dom_min = mp.origin_dt.xyz + margin;
    let dom_max = mp.origin_dt.xyz + vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)) * mp.spacing_g.xyz - margin;
    let allow_unbounded_flight = (melt_f >= 0.45 || dmg >= 0.65) && (mp.obs0.z <= 0.0);
    let y_lo = select(
      min(max(dom_min.y, mp.scale_fric.y), dom_max.y),
      mp.scale_fric.y + select(max(0.012, p.f2_r.w * 0.45), max(0.025, p.f2_r.w), is_rubble_ballistic),
      allow_unbounded_flight
    );
    if (!allow_unbounded_flight) {
      if (pos_next.x <= dom_min.x) { pos_next.x = dom_min.x; v_new.x = max(0.0, v_new.x); }
      else if (pos_next.x >= dom_max.x) { pos_next.x = dom_max.x; v_new.x = min(0.0, v_new.x); }
      if (pos_next.y <= y_lo) { pos_next.y = y_lo; v_new.y = max(0.0, v_new.y); }
      else if (pos_next.y >= dom_max.y) { pos_next.y = dom_max.y; v_new.y = min(0.0, v_new.y); }
      if (pos_next.z <= dom_min.z) { pos_next.z = dom_min.z; v_new.z = max(0.0, v_new.z); }
      else if (pos_next.z >= dom_max.z) { pos_next.z = dom_max.z; v_new.z = min(0.0, v_new.z); }
    } else {
      // Unilateral physical floor contact + inelastic rubble bounce + Coulomb ground friction across multi-km arena
      if (pos_next.y <= y_lo) {
        pos_next.y = y_lo;
        let g_norm = max(0.0, -mp.spacing_g.w);
        let mu_f = max(0.0, mp.scale_fric.z) * select(1.0, 1.45, is_rubble_ballistic);
        if (v_new.y < 0.0) {
          let dv_n = -v_new.y;
          if (is_rubble_ballistic && dv_n > 2.2) {
            v_new.y = dv_n * 0.22;
            omega_r = omega_r * 0.55 + vec3<f32>(v_new.z, 0.0, -v_new.x) * 0.08;
          } else {
            v_new.y = 0.0;
            if (is_rubble_ballistic) { omega_r *= exp(-8.0 * dt); }
          }
          let vt_len = length(vec2<f32>(v_new.x, v_new.z));
          if (vt_len > 1.0e-5) {
            let s_t = max(0.0, 1.0 - mu_f * (dv_n + g_norm * dt) / vt_len);
            v_new.x *= s_t;
            v_new.z *= s_t;
          }
        } else {
          if (is_rubble_ballistic) { omega_r *= exp(-8.0 * dt); }
          let vt_len = length(vec2<f32>(v_new.x, v_new.z));
          if (vt_len > 1.0e-5) {
            let s_t = max(0.0, 1.0 - mu_f * g_norm * dt / vt_len);
            v_new.x *= s_t;
            v_new.z *= s_t;
          }
        }
      }
      pos_next.x = clamp(pos_next.x, -12000.0, 12000.0);
      pos_next.y = min(pos_next.y, 6000.0);
      pos_next.z = clamp(pos_next.z, -12000.0, 12000.0);
    }
    if (mp.obs0.z > 0.0 && pos_next.y < mp.obs0.w && p.pos_m.y < mp.obs0.w) {
      let prev_r = length(vec2<f32>(p.pos_m.x - mp.obs0.x, p.pos_m.z - mp.obs0.y));
      if (prev_r <= mp.obs0.z + 0.35) {
        let rxz = vec2<f32>(pos_next.x - mp.obs0.x, pos_next.z - mp.obs0.y);
        let r_len = length(rxz);
        if (r_len > mp.obs0.z) {
          let nr = rxz / max(1.0e-5, r_len);
          pos_next.x = mp.obs0.x + nr.x * mp.obs0.z;
          pos_next.z = mp.obs0.y + nr.y * mp.obs0.z;
          let v_rad = v_new.x * nr.x + v_new.z * nr.y;
          if (v_rad > 0.0) {
            v_new.x -= nr.x * v_rad;
            v_new.z -= nr.y * v_rad;
          }
        }
      }
    }
    p.pos_m = vec4<f32>(pos_next, mass);

    if (is_rubble_ballistic) {
      let skew_w = mat3x3<f32>(
        vec3<f32>(0.0, omega_r.z, -omega_r.y),
        vec3<f32>(-omega_r.z, 0.0, omega_r.x),
        vec3<f32>(omega_r.y, -omega_r.x, 0.0)
      );
      let I_mat = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
      F_new = mat3_polar_rot((I_mat + dt * skew_w) * F_new);
      J_new = 1.0;
      c0 = omega_r;
      c1 = vec3<f32>(0.0);
      c2 = vec3<f32>(0.0);
    } else {
    let C_mat = mat3x3<f32>(c0, c1, c2);
    let I_mat = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    let F_trial = (I_mat + dt * C_mat) * F_new;
    let det_trial = mat3_det(F_trial);
    J_new = clamp(det_trial, 0.38, 2.80);

    if (melt_f >= 0.95 || det_trial <= 0.05) {
      // Molten liquid phase (anneals prior solid cracks/plasticity cleanly!) or extreme inversion recovery
      let j3 = pow(J_new, 1.0 / 3.0);
      F_new = mat3x3<f32>(vec3<f32>(j3, 0.0, 0.0), vec3<f32>(0.0, j3, 0.0), vec3<f32>(0.0, 0.0, j3));
      if (melt_f >= 0.95) {
        dmg = 0.0;
        eq_pl = 0.0;
      }
    } else {
      let B = F_trial * transpose(F_trial);
      let j_m23 = pow(J_new, -2.0 / 3.0);
      let tr_iso = (B[0].x + B[1].y + B[2].z) * j_m23;
      let d_iso = tr_iso * (1.0 / 3.0);
      let b0 = B[0] * j_m23 - vec3<f32>(d_iso, 0.0, 0.0);
      let b1 = B[1] * j_m23 - vec3<f32>(0.0, d_iso, 0.0);
      let b2 = B[2] * j_m23 - vec3<f32>(0.0, 0.0, d_iso);
      let dev_norm2 = dot(b0, b0) + dot(b1, b1) + dot(b2, b2);
      let s_eq = sqrt(max(0.0, dev_norm2) * (1.0 / 6.0));

      let m_mat = k_mat + 1.3333333 * g_mat;
      let m_cfl = 0.14 * rho0 * (dx_min / max(1.0e-5, dt)) * (dx_min / max(1.0e-5, dt));
      let g_num = g_mat * min(1.0, m_cfl / max(1.0e5, m_mat));
      let metallic = clamp(mat.pbr0.w, 0.0, 1.0);
      let pugh = g_mat / max(1.0e8, k_mat);
      let brittleness = clamp((pugh - 0.36) / 0.28 + 0.38 * (1.0 - metallic), 0.0, 1.0);
      let soft_t = clamp(1.0 - 0.90 * pow(max(0.0, t_p - 300.0) / max(120.0, t_melt - 300.0), 1.8), 0.04, 1.0);
      let eps_y_stress = (sig_y0 * soft_t) / max(1.0e6, 3.0 * g_num);
      let eps_y = clamp(eps_y_stress, mix(0.032, 0.018, brittleness) * soft_t, mix(0.14, 0.06, brittleness) * soft_t);
      let eps_frac = max(eps_y * mix(2.4, 1.4, brittleness), mix(0.24, 0.075, brittleness));
      let eps_tens = max(eps_y * 1.1, mix(0.14, 0.045, brittleness));

      // Substep-invariant tensile cavitation / spalling damage
      let tens_excess = max(0.0, J_new - (1.0 + eps_tens));
      if (tens_excess > 0.0) {
        dmg = clamp(max(dmg, tens_excess / max(0.01, eps_tens)), 0.0, 1.0);
      }

      var relax = melt_f * 0.5;
      if (s_eq > eps_y) {
        let d_ep = s_eq - eps_y;
        // Scale Taylor-Quinney adiabatic plastic heating strictly by actual CFL-consistent, damage-degraded stress (zero phantom self-heating!)
        let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
        let sig_y_eff = min(sig_y0 * soft_t, 3.0 * g_num * eps_y) * intact_tens;
        dh_total += 0.9 * (sig_y_eff * d_ep / rho0);
        eq_pl += d_ep;
        dmg = clamp(max(dmg, eq_pl / max(0.015, eps_frac)), 0.0, 1.0);
        relax = max(relax, clamp(d_ep / max(s_eq, 1.0e-5), 0.0, 0.92));
      }
      if (dmg >= 0.95) {
        relax = max(relax, 0.90);
      }

      if (relax > 1.0e-4) {
        let R_rot = mat3_polar_rot(F_trial);
        let j3 = pow(J_new, 1.0 / 3.0);
        let F_iso = mat3x3<f32>(R_rot[0] * j3, R_rot[1] * j3, R_rot[2] * j3);
        F_new = mat3x3<f32>(
          mix(F_trial[0], F_iso[0], relax),
          mix(F_trial[1], F_iso[1], relax),
          mix(F_trial[2], F_iso[2], relax)
        );
      } else {
        F_new = F_trial;
      }
      // Enforce exact det(F_new) === J_new on BOTH elastic and plastic paths!
      let d_new = mat3_det(F_new);
      if (d_new > 0.05) {
        let fix_s = pow(J_new / d_new, 1.0 / 3.0);
        F_new = mat3x3<f32>(F_new[0] * fix_s, F_new[1] * fix_s, F_new[2] * fix_s);
      } else {
        let j3 = pow(J_new, 1.0 / 3.0);
        F_new = mat3x3<f32>(vec3<f32>(j3, 0.0, 0.0), vec3<f32>(0.0, j3, 0.0), vec3<f32>(0.0, 0.0, j3));
      }
    }
    }
  }

  // Exact reversible 3-phase Stefan enthalpy inversion (supports solid <-> liquid <-> vaporization -> plasma!)
  h_cur = clamp(h_cur + dh_total, cp_mat * 1.9, h_vap_hi + cp_mat * 3.0e9);
  if (h_cur <= h_sol) {
    t_p = max(1.9, h_cur / cp_mat);
    phase_f = 0.0;
  } else if (h_cur < h_liq) {
    t_p = t_melt;
    phase_f = clamp((h_cur - h_sol) / dh_fus, 0.0, 1.0);
  } else if (h_cur <= h_boil_lo) {
    t_p = min(t_boil, t_melt + (h_cur - h_liq) / cp_mat);
    phase_f = 1.0;
  } else if (h_cur < h_vap_hi) {
    t_p = t_boil;
    phase_f = 1.0 + clamp((h_cur - h_boil_lo) / dh_vap, 0.0, 1.0);
  } else {
    t_p = min(3.0e9, t_boil + (h_cur - h_vap_hi) / cp_mat);
    phase_f = 2.0;
  }
  if (phase_f >= 0.95) {
    dmg = 0.0;
    eq_pl = 0.0;
  }

  p.vel_v0 = vec4<f32>(v_new, p.vel_v0.w);
  p.f0_j = vec4<f32>(F_new[0], J_new);
  p.f1_ep = vec4<f32>(F_new[1], eq_pl);
  p.f2_r = vec4<f32>(F_new[2], p.f2_r.w);
  p.c0_mf = vec4<f32>(c0, phase_f);
  p.c1_dm = vec4<f32>(c1, dmg);
  p.c2_t = vec4<f32>(c2, t_p);
  particles[pi] = p;
}
`,St=`
${w}
${v}
${ht}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read_write> bonds: array<UnifiedMpmBond>;
@group(0) @binding(5) var<storage, read_write> xpbd_accum: array<atomic<u32>>;

fn atomic_add_f32_xpbd(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

@compute @workgroup_size(64)
fn mpm_xpbd_clear_dx(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let b = pi * 8u;
  atomicStore(&xpbd_accum[b + 0u], 0u);
  atomicStore(&xpbd_accum[b + 1u], 0u);
  atomicStore(&xpbd_accum[b + 2u], 0u);
  atomicStore(&xpbd_accum[b + 3u], 0u);
  atomicStore(&xpbd_accum[b + 4u], 0u);
  atomicStore(&xpbd_accum[b + 5u], 0u);
  atomicStore(&xpbd_accum[b + 6u], 0u);
  atomicStore(&xpbd_accum[b + 7u], 0u);
}

@compute @workgroup_size(64)
fn mpm_xpbd_bonds(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= mp.melt_cfg.w) { return; }
  var bd = bonds[bi];
  if ((bd.ij_flags.z & 1u) == 0u) { return; }

  let ia = bd.ij_flags.x;
  let ib = bd.ij_flags.y;
  if (ia >= mp.counts.x || ib >= mp.counts.x) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let pa = particles[ia];
  let pb = particles[ib];
  if (pa.pos_m.w <= 0.0 || pb.pos_m.w <= 0.0) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let mf_a = clamp(pa.c0_mf.w, 0.0, 1.0);
  let mf_b = clamp(pb.c0_mf.w, 0.0, 1.0);
  // Exact Stefan melt bond dissolution: once solid crystal melts past 35%, lattice cohesion vanishes cleanly!
  if (mf_a > 0.35 || mf_b > 0.35) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let mta = mpm_meta[ia];
  let mtb = mpm_meta[ib];
  let pin_a = ((mta.flags & 1u) != 0u) && (mf_a < 0.55);
  let pin_b = ((mtb.flags & 1u) != 0u) && (mf_b < 0.55);
  let wa = select(1.0 / max(1.0e-4, pa.pos_m.w), 0.0, pin_a);
  let wb = select(1.0 / max(1.0e-4, pb.pos_m.w), 0.0, pin_b);
  let w_sum = wa + wb;
  if (w_sum <= 1.0e-12) { return; }

  let d_vec = pb.pos_m.xyz - pa.pos_m.xyz;
  let L = length(d_vec);
  if (!(L > 1.0e-5)) { return; }
  let n_ab = d_vec / L;

  let max_m = max(1u, arrayLength(&materials)) - 1u;
  let mat_a = materials[min(mta.mat_id, max_m)];
  let mat_b = materials[min(mtb.mat_id, max_m)];

  let k_a = max(1.0e8, mat_a.mech.y); let g_a = max(1.0e7, mat_a.mech.z);
  let k_b = max(1.0e8, mat_b.mech.y); let g_b = max(1.0e7, mat_b.mech.z);
  let e_a = (9.0 * k_a * g_a) / max(1.0e8, 3.0 * k_a + g_a);
  let e_b = (9.0 * k_b * g_b) / max(1.0e8, 3.0 * k_b + g_b);

  let soft_a = clamp(1.0 - 0.90 * pow(max(0.0, pa.c2_t.w - 300.0) / max(120.0, max(250.0, mat_a.thermo.x) - 300.0), 1.8), 0.04, 1.0);
  let soft_b = clamp(1.0 - 0.90 * pow(max(0.0, pb.c2_t.w - 300.0) / max(120.0, max(250.0, mat_b.thermo.x) - 300.0), 1.8), 0.04, 1.0);
  let e_eff = max(1.0e6, min(e_a * soft_a, e_b * soft_b) * (1.0 - max(mf_a, mf_b)) * max(0.05, 1.0 - bd.rest.w));
  let sig_y_eff = max(1.0e5, min(max(1.0e5, mat_a.mech.w) * soft_a, max(1.0e5, mat_b.mech.w) * soft_b));

  let brit_a = clamp((g_a / k_a - 0.36) / 0.28 + 0.38 * (1.0 - clamp(mat_a.pbr0.w, 0.0, 1.0)), 0.0, 1.0);
  let brit_b = clamp((g_b / k_b - 0.36) / 0.28 + 0.38 * (1.0 - clamp(mat_b.pbr0.w, 0.0, 1.0)), 0.0, 1.0);
  let brit = max(brit_a, brit_b);

  let L0 = max(1.0e-4, bd.rest.x);
  let L_rest = max(0.35 * L0, L0 + bd.rest.z);
  let dl = L - L_rest;
  if (abs(dl) < 1.0e-7) { return; }

  let dt = max(1.0e-5, mp.origin_dt.w);
  let area = max(1.0e-5, bd.rest.y);
  let alpha_tilde = L0 / max(1.0, e_eff * area * dt * dt);
  var lam = -dl / (w_sum + alpha_tilde);
  let sigma_bond = abs(lam) / max(1.0e-12, area * dt * dt);

  // Asymmetric tension vs compression strength derived from Gate 1-2 Pugh/Pettifor brittleness
  let sig_lim = select(
    sig_y_eff * mix(1.2, 2.2, brit),
    sig_y_eff * mix(1.0, 0.28, brit),
    dl > 0.0
  );

  var snapped = false;
  if (sigma_bond > sig_lim) {
    let excess = max(0.0, 1.0 - sig_lim / sigma_bond);
    lam *= (sig_lim / sigma_bond);
    let eps_over = (abs(dl) / L0) * excess;
    let plast_frac = mix(0.85, 0.12, brit);
    let old_pl = bd.rest.z;
    let d_l_plast = sign(dl) * abs(dl) * excess * plast_frac * 0.35;
    bd.rest.z = clamp(old_pl + d_l_plast, -0.35 * L0, 0.45 * L0);

    let eps_frac_bond = mix(0.22, 0.020, brit);
    let tens_boost = select(0.42, mix(1.0, 2.6, brit), dl > 0.0);
    let d_dmg = (eps_over / max(0.004, eps_frac_bond)) * tens_boost * 0.45;
    bd.rest.w = clamp(bd.rest.w + d_dmg, 0.0, 1.0);
    if (bd.rest.w >= 0.98) {
      bd.rest.w = 1.0;
      bd.ij_flags.z = bd.ij_flags.z & (~1u);
      lam = 0.0;
      snapped = true;
    }
    bonds[bi] = bd;

    let ep_inc = abs(bd.rest.z - old_pl) / L0;
    let rho_avg = max(100.0, 0.5 * (mat_a.mech.x + mat_b.mech.x));
    let dh_inc = 0.9 * sig_lim * ep_inc / rho_avg;
    let dmg_u = u32(round(bd.rest.w * 1.0e6));
    let ba = ia * 8u;
    let bb = ib * 8u;
    if (ep_inc > 1.0e-6) {
      if (wa > 0.0) {
        atomic_add_f32_xpbd(&xpbd_accum[ba + 4u], ep_inc * 0.5);
        atomic_add_f32_xpbd(&xpbd_accum[ba + 5u], dh_inc * 0.5);
      }
      if (wb > 0.0) {
        atomic_add_f32_xpbd(&xpbd_accum[bb + 4u], ep_inc * 0.5);
        atomic_add_f32_xpbd(&xpbd_accum[bb + 5u], dh_inc * 0.5);
      }
    }
    if (dmg_u > 10000u) {
      atomicMax(&xpbd_accum[ba + 6u], dmg_u);
      atomicMax(&xpbd_accum[bb + 6u], dmg_u);
      atomicAdd(&xpbd_accum[ba + 3u], 1u);
      atomicAdd(&xpbd_accum[bb + 3u], 1u);
    }
  }

  if (snapped || abs(lam) < 1.0e-12) { return; }

  // Exact Newton's-3rd-Law symmetric mass-split Jacobi weighting:
  // same scalar jacobi_w = 1.60 / max(deg_a, deg_b) on BOTH endpoints guarantees:
  //   1) m_a * dx_a + m_b * dx_b === 0 (exact linear & angular momentum conservation!),
  //   2) worst-case 1D checkerboard |1 - deg * jacobi_w| = 0.60 < 1 (and 3D isotropic ~0.47),
  //      unconditionally stable for any graph & E -> inf while converging ~3x faster on long beams!
  let deg_a = max(1u, bd.ij_flags.w & 0xffffu);
  let deg_b = max(1u, (bd.ij_flags.w >> 16u) & 0xffffu);
  let jacobi_w = 1.60 / f32(max(deg_a, deg_b));
  let lam_w = lam * jacobi_w;

  if (wa > 0.0) {
    let dx_a = (-wa * lam_w) * n_ab;
    let ba = ia * 8u;
    atomic_add_f32_xpbd(&xpbd_accum[ba + 0u], dx_a.x);
    atomic_add_f32_xpbd(&xpbd_accum[ba + 1u], dx_a.y);
    atomic_add_f32_xpbd(&xpbd_accum[ba + 2u], dx_a.z);
    atomicAdd(&xpbd_accum[ba + 3u], 1u);
  }
  if (wb > 0.0) {
    let dx_b = (wb * lam_w) * n_ab;
    let bb = ib * 8u;
    atomic_add_f32_xpbd(&xpbd_accum[bb + 0u], dx_b.x);
    atomic_add_f32_xpbd(&xpbd_accum[bb + 1u], dx_b.y);
    atomic_add_f32_xpbd(&xpbd_accum[bb + 2u], dx_b.z);
    atomicAdd(&xpbd_accum[bb + 3u], 1u);
  }
}

@compute @workgroup_size(64)
fn mpm_xpbd_apply(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let b = pi * 8u;
  let touches = atomicLoad(&xpbd_accum[b + 3u]);
  if (touches == 0u) { return; }

  var p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);

  let dx_raw = vec3<f32>(
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 0u])),
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 1u])),
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 2u]))
  );
  let ep_add = bitcast<f32>(atomicLoad(&xpbd_accum[b + 4u]));
  let dh_add = bitcast<f32>(atomicLoad(&xpbd_accum[b + 5u]));
  let dmg_bond = f32(atomicLoad(&xpbd_accum[b + 6u])) * 1.0e-6;

  if (!is_pinned_solid && (abs(dx_raw.x) < 10.0 && abs(dx_raw.y) < 10.0 && abs(dx_raw.z) < 10.0)) {
    let dt = max(1.0e-5, mp.origin_dt.w);
    let nx = mp.grid_dims.x;
    let ny = mp.grid_dims.y;
    let nz = mp.grid_dims.z;
    let margin = mp.spacing_g.xyz * 1.1;
    let dom_min = mp.origin_dt.xyz + margin;
    let dom_max = mp.origin_dt.xyz + vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)) * mp.spacing_g.xyz - margin;
    let y_lo = min(max(dom_min.y, mp.scale_fric.y), dom_max.y);

    var pos_next = p.pos_m.xyz + dx_raw;
    pos_next.x = clamp(pos_next.x, dom_min.x, dom_max.x);
    pos_next.y = clamp(pos_next.y, y_lo, dom_max.y);
    pos_next.z = clamp(pos_next.z, dom_min.z, dom_max.z);
    if (mp.obs0.z > 0.0 && pos_next.y < mp.obs0.w && p.pos_m.y < mp.obs0.w) {
      let prev_r = length(vec2<f32>(p.pos_m.x - mp.obs0.x, p.pos_m.z - mp.obs0.y));
      if (prev_r <= mp.obs0.z + 0.35) {
        let rxz = vec2<f32>(pos_next.x - mp.obs0.x, pos_next.z - mp.obs0.y);
        let r_len = length(rxz);
        if (r_len > mp.obs0.z) {
          let nr = rxz / max(1.0e-5, r_len);
          pos_next.x = mp.obs0.x + nr.x * mp.obs0.z;
          pos_next.z = mp.obs0.y + nr.y * mp.obs0.z;
        }
      }
    }
    let actual_dx = pos_next - p.pos_m.xyz;
    let dx_min = min(mp.spacing_g.x, min(mp.spacing_g.y, mp.spacing_g.z));
    let v_cap = min(65.0, 0.45 * dx_min / dt);
    var v_next = p.vel_v0.xyz + (actual_dx / dt) * 0.94;
    let spd = length(v_next);
    if (spd > v_cap) {
      v_next = v_next * (v_cap / spd);
    }
    p.pos_m = vec4<f32>(pos_next, mass);
    p.vel_v0 = vec4<f32>(v_next, p.vel_v0.w);
  }

  if (ep_add > 0.0 && ep_add < 10.0) {
    p.f1_ep.w = p.f1_ep.w + ep_add;
  }
  if (dmg_bond > 0.0 && melt_f < 0.95) {
    p.c1_dm.w = clamp(max(p.c1_dm.w, dmg_bond), 0.0, 1.0);
  }
  if (dh_add > 0.0 && dh_add < 1.0e7) {
    let mat = materials[min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u)];
    let t_melt = max(250.0, mat.thermo.x);
    let cp_mat = max(120.0, mat.thermo.z);
    let dh_fus = max(2.0e4, mat.phase.x);
    let h_sol = cp_mat * t_melt;
    let h_liq = h_sol + dh_fus;
    let h_new = clamp(cp_mat * max(1.9, p.c2_t.w) + melt_f * dh_fus + dh_add, cp_mat * 1.9, h_liq + cp_mat * 6500.0);
    if (h_new <= h_sol) {
      p.c2_t.w = max(1.9, h_new / cp_mat);
      p.c0_mf.w = 0.0;
    } else if (h_new >= h_liq) {
      p.c2_t.w = min(8000.0, t_melt + (h_new - h_liq) / cp_mat);
      p.c0_mf.w = 1.0;
    } else {
      p.c2_t.w = t_melt;
      p.c0_mf.w = clamp((h_new - h_sol) / dh_fus, 0.0, 1.0);
    }
  }
  particles[pi] = p;
}
`,Ct=`
${v}
${ht}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read_write> melt_field: array<atomic<u32>>;

fn atomic_add_f32_melt(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

@compute @workgroup_size(64)
fn mpm_clear_melt_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vx = gid.x;
  let total = mp.melt_cfg.x * mp.melt_cfg.y * mp.melt_cfg.z;
  if (vx >= total) { return; }
  let b = vx * 4u;
  atomicStore(&melt_field[b + 0u], 0u);
  atomicStore(&melt_field[b + 1u], 0u);
  atomicStore(&melt_field[b + 2u], 0u);
  atomicStore(&melt_field[b + 3u], 0u);
}

@compute @workgroup_size(64)
fn mpm_splat_melt_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let p = particles[pi];
  if (p.pos_m.w <= 0.0) { return; }
  // Skip vaporized gas/plasma puffs (only liquid metal 0.25..1.5 splats into the molten puddle isosurface!)
  if (p.c0_mf.w > 1.5 || (mpm_meta[pi].flags & 32u) != 0u) { return; }
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  if (melt_f < 0.25) { return; }

  let mnx = mp.melt_cfg.x;
  let mny = mp.melt_cfg.y;
  let mnz = mp.melt_cfg.z;
  if (mnx < 4u || mny < 4u || mnz < 4u) { return; }

  let dom_size = vec3<f32>(
    f32(mp.grid_dims.x - 1u) * mp.spacing_g.x,
    f32(mp.grid_dims.y - 1u) * mp.spacing_g.y,
    f32(mp.grid_dims.z - 1u) * mp.spacing_g.z
  );
  // Skip droplets outside the crisp core melt-isosurface grid (they render seamlessly via analytical smooth
  // velocity-aligned liquid droplets without bloating or clipping the core 64^3 voxel isosurface!)
  let dom_max_m = mp.origin_dt.xyz + dom_size;
  if (any(p.pos_m.xyz < mp.origin_dt.xyz) || any(p.pos_m.xyz > dom_max_m)) { return; }
  // Smoothly restrict 64^3 voxel puddle isosurface to slow coalescing pools (< 3.5 m/s) while fast ballistic
  // droplets render cleanly via exact continuous analytical ray-casted liquid ellipsoids (zero stair-steps!)
  let spd_p = length(p.vel_v0.xyz);
  let puddle_w = 1.0 - smoothstep(0.8, 3.5, spd_p);
  if (puddle_w <= 1.0e-4) { return; }
  let m_step = dom_size / vec3<f32>(f32(mnx), f32(mny), f32(mnz));
  let m_max = max(m_step.x, max(m_step.y, m_step.z));
  let h_phys = max(0.048, 1.55 * max(0.022, p.f2_r.w));
  let h = max(1.15 * m_max, h_phys);
  let inv_h = 1.0 / h;
  let vol_scale = clamp((h_phys / h) * (h_phys / h), 0.58, 1.0);
  let melt_vis = smoothstep(0.25, 0.58, melt_f) * vol_scale * puddle_w;

  let rel = (p.pos_m.xyz - mp.origin_dt.xyz) / m_step - vec3<f32>(0.5);
  let rx = min(12, i32(ceil(h / max(1.0e-4, m_step.x))));
  let ry = min(12, i32(ceil(h / max(1.0e-4, m_step.y))));
  let rz = min(12, i32(ceil(h / max(1.0e-4, m_step.z))));
  let cx = i32(round(rel.x));
  let cy = i32(round(rel.y));
  let cz = i32(round(rel.z));

  let x0 = max(0, cx - rx); let x1 = min(i32(mnx) - 1, cx + rx);
  let y0 = max(0, cy - ry); let y1 = min(i32(mny) - 1, cy + ry);
  let z0 = max(0, cz - rz); let z1 = min(i32(mnz) - 1, cz + rz);

  let mt = mpm_meta[pi];
  let mat_id = mt.mat_id & 0xffu;
  let honor_cut = (mt.flags & 16u) != 0u;
  let temp_k = max(1.9, p.c2_t.w);

  for (var iz = z0; iz <= z1; iz = iz + 1) {
    let wz = mp.origin_dt.z + (f32(iz) + 0.5) * m_step.z;
    let dz = wz - p.pos_m.z;
    for (var iy = y0; iy <= y1; iy = iy + 1) {
      let wy = mp.origin_dt.y + (f32(iy) + 0.5) * m_step.y;
      let dy = wy - p.pos_m.y;
      for (var ix = x0; ix <= x1; ix = ix + 1) {
        let wx = mp.origin_dt.x + (f32(ix) + 0.5) * m_step.x;
        let dx = wx - p.pos_m.x;
        let q = sqrt(dx * dx + dy * dy + dz * dz) * inv_h;
        if (q >= 1.0) { continue; }
        let omq = 1.0 - q;
        let w = omq * omq * (1.0 + 2.0 * q) * 1.15 * melt_vis;
        if (w <= 1.0e-5) { continue; }
        let vi = ((u32(iz) * mny + u32(iy)) * mnx + u32(ix)) * 4u;
        atomic_add_f32_melt(&melt_field[vi + 0u], w);
        atomic_add_f32_melt(&melt_field[vi + 1u], w * temp_k);
        let qw = min(0x00ffffffu, u32(clamp(w * 65535.0, 1.0, 16777215.0)));
        atomicMax(&melt_field[vi + 2u], (qw << 8u) | mat_id);
        if (honor_cut) {
          atomic_add_f32_melt(&melt_field[vi + 3u], w);
        }
      }
    }
  }
}
`,wt=`
${v}
${ht}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read_write> metrics_out: array<f32>;

// 24 floats per thread * 64 threads = 6,144 B workgroup storage (<= 16,384 B!)
var<workgroup> sh_act: array<f32, 64>;
var<workgroup> sh_molt_cnt: array<f32, 64>;
var<workgroup> sh_frac_cnt: array<f32, 64>;
var<workgroup> sh_mass: array<f32, 64>;
var<workgroup> sh_molt_mass: array<f32, 64>;
var<workgroup> sh_max_t: array<f32, 64>;
var<workgroup> sh_max_dmg: array<f32, 64>;
var<workgroup> sh_max_ep: array<f32, 64>;
var<workgroup> sh_ke: array<f32, 64>;
var<workgroup> sh_b0_m: array<f32, 64>;
var<workgroup> sh_b0_mx: array<f32, 64>;
var<workgroup> sh_b0_my: array<f32, 64>;
var<workgroup> sh_b0_mz: array<f32, 64>;
var<workgroup> sh_b0_mvx: array<f32, 64>;
var<workgroup> sh_b0_mvy: array<f32, 64>;
var<workgroup> sh_b0_mvz: array<f32, 64>;
var<workgroup> sh_b0_cxx: array<f32, 64>;
var<workgroup> sh_b0_cyy: array<f32, 64>;
var<workgroup> sh_b0_cxy: array<f32, 64>;
var<workgroup> sh_b0_czz: array<f32, 64>;
var<workgroup> sh_b0_czy: array<f32, 64>;
var<workgroup> sh_b1_frac: array<f32, 64>;
var<workgroup> sh_b2_frac: array<f32, 64>;
var<workgroup> sh_b3_molt: array<f32, 64>;

@compute @workgroup_size(64)
fn mpm_reduce_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let cap = mp.counts.x;
  var act = 0.0;
  var molt_cnt = 0.0;
  var frac_cnt = 0.0;
  var tot_m = 0.0;
  var molt_m = 0.0;
  var max_t = 0.0;
  var max_dmg = 0.0;
  var max_ep = 0.0;
  var ke = 0.0;
  var b0_m = 0.0;
  var b0_mx = 0.0; var b0_my = 0.0; var b0_mz = 0.0;
  var b0_mvx = 0.0; var b0_mvy = 0.0; var b0_mvz = 0.0;
  var b1_frac = 0.0;
  var b2_frac = 0.0;
  var b3_molt = 0.0;

  // Pass 1: Scalar totals & body-0 exact COM (cx, cy, cz)
  for (var i = tid; i < cap; i = i + 64u) {
    let p = particles[i];
    let m = p.pos_m.w;
    if (m <= 0.0) { continue; }
    let mt = mpm_meta[i];
    let mf = clamp(p.c0_mf.w, 0.0, 1.0);
    let dm = clamp(p.c1_dm.w, 0.0, 1.0);
    let tk = p.c2_t.w;
    let ep = p.f1_ep.w;
    let v = p.vel_v0.xyz;
    act += 1.0;
    if (mf >= 0.5) { molt_cnt += 1.0; }
    if (dm >= 0.65) { frac_cnt += 1.0; }
    tot_m += m;
    molt_m += m * mf;
    max_t = max(max_t, tk);
    max_dmg = max(max_dmg, dm);
    max_ep = max(max_ep, ep);
    ke += 0.5 * m * dot(v, v);
    if (mt.body_id == 0u) {
      b0_m += m;
      b0_mx += m * p.pos_m.x; b0_my += m * p.pos_m.y; b0_mz += m * p.pos_m.z;
      b0_mvx += m * v.x; b0_mvy += m * v.y; b0_mvz += m * v.z;
    } else if (mt.body_id == 1u && dm >= 0.5) {
      b1_frac += 1.0;
    } else if (mt.body_id == 2u && dm >= 0.5) {
      b2_frac += 1.0;
    } else if (mt.body_id == 3u && mf >= 0.35) {
      b3_molt += m * mf;
    }
  }

  sh_act[tid] = act; sh_molt_cnt[tid] = molt_cnt; sh_frac_cnt[tid] = frac_cnt;
  sh_mass[tid] = tot_m; sh_molt_mass[tid] = molt_m;
  sh_max_t[tid] = max_t; sh_max_dmg[tid] = max_dmg; sh_max_ep[tid] = max_ep; sh_ke[tid] = ke;
  sh_b0_m[tid] = b0_m; sh_b0_mx[tid] = b0_mx; sh_b0_my[tid] = b0_my; sh_b0_mz[tid] = b0_mz;
  sh_b0_mvx[tid] = b0_mvx; sh_b0_mvy[tid] = b0_mvy; sh_b0_mvz[tid] = b0_mvz;
  sh_b1_frac[tid] = b1_frac; sh_b2_frac[tid] = b2_frac; sh_b3_molt[tid] = b3_molt;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_act[tid] += sh_act[tid + s];
      sh_molt_cnt[tid] += sh_molt_cnt[tid + s];
      sh_frac_cnt[tid] += sh_frac_cnt[tid + s];
      sh_mass[tid] += sh_mass[tid + s];
      sh_molt_mass[tid] += sh_molt_mass[tid + s];
      sh_max_t[tid] = max(sh_max_t[tid], sh_max_t[tid + s]);
      sh_max_dmg[tid] = max(sh_max_dmg[tid], sh_max_dmg[tid + s]);
      sh_max_ep[tid] = max(sh_max_ep[tid], sh_max_ep[tid + s]);
      sh_ke[tid] += sh_ke[tid + s];
      sh_b0_m[tid] += sh_b0_m[tid + s];
      sh_b0_mx[tid] += sh_b0_mx[tid + s];
      sh_b0_my[tid] += sh_b0_my[tid + s];
      sh_b0_mz[tid] += sh_b0_mz[tid + s];
      sh_b0_mvx[tid] += sh_b0_mvx[tid + s];
      sh_b0_mvy[tid] += sh_b0_mvy[tid + s];
      sh_b0_mvz[tid] += sh_b0_mvz[tid + s];
      sh_b1_frac[tid] += sh_b1_frac[tid + s];
      sh_b2_frac[tid] += sh_b2_frac[tid + s];
      sh_b3_molt[tid] += sh_b3_molt[tid + s];
    }
    workgroupBarrier();
  }

  // Pass 2: Translation-invariant centered second moments about COM (zero f32 E[x^2]-E[x]^2 cancellation!)
  let total_b0_m = sh_b0_m[0];
  var cx = 0.0; var cy = 0.0; var cz = 0.0;
  if (total_b0_m > 1.0e-6) {
    cx = sh_b0_mx[0] / total_b0_m;
    cy = sh_b0_my[0] / total_b0_m;
    cz = sh_b0_mz[0] / total_b0_m;
  }
  var cxx = 0.0; var cyy = 0.0; var cxy = 0.0;
  var czz = 0.0; var czy = 0.0;
  if (total_b0_m > 1.0e-6) {
    for (var i = tid; i < cap; i = i + 64u) {
      let p = particles[i];
      let m = p.pos_m.w;
      if (m <= 0.0) { continue; }
      let mt = mpm_meta[i];
      if (mt.body_id == 0u) {
        let dx0 = p.pos_m.x - cx;
        let dy0 = p.pos_m.y - cy;
        let dz0 = p.pos_m.z - cz;
        cxx += m * dx0 * dx0;
        cyy += m * dy0 * dy0;
        cxy += m * dx0 * dy0;
        czz += m * dz0 * dz0;
        czy += m * dz0 * dy0;
      }
    }
  }
  sh_b0_cxx[tid] = cxx; sh_b0_cyy[tid] = cyy; sh_b0_cxy[tid] = cxy;
  sh_b0_czz[tid] = czz; sh_b0_czy[tid] = czy;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_b0_cxx[tid] += sh_b0_cxx[tid + s];
      sh_b0_cyy[tid] += sh_b0_cyy[tid + s];
      sh_b0_cxy[tid] += sh_b0_cxy[tid + s];
      sh_b0_czz[tid] += sh_b0_czz[tid + s];
      sh_b0_czy[tid] += sh_b0_czy[tid + s];
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    metrics_out[0] = sh_act[0];
    metrics_out[1] = sh_molt_cnt[0];
    metrics_out[2] = sh_frac_cnt[0];
    metrics_out[3] = sh_mass[0];
    metrics_out[4] = sh_molt_mass[0];
    metrics_out[5] = sh_max_t[0];
    metrics_out[6] = sh_max_dmg[0];
    metrics_out[7] = sh_max_ep[0];
    metrics_out[8] = sh_ke[0];
    metrics_out[9] = sh_b0_m[0];
    metrics_out[10] = sh_b0_mx[0];
    metrics_out[11] = sh_b0_my[0];
    metrics_out[12] = sh_b0_mz[0];
    metrics_out[13] = sh_b0_mvx[0];
    metrics_out[14] = sh_b0_mvy[0];
    metrics_out[15] = sh_b0_mvz[0];
    metrics_out[16] = sh_b0_cxx[0];
    metrics_out[17] = sh_b0_cyy[0];
    metrics_out[18] = sh_b0_cxy[0];
    metrics_out[19] = sh_b0_czz[0];
    metrics_out[20] = sh_b0_czy[0];
    metrics_out[21] = sh_b1_frac[0];
    metrics_out[22] = sh_b2_frac[0];
    metrics_out[23] = sh_b3_molt[0];
  }
  workgroupBarrier();

  // Pass 3: Active solid/liquid MPM spatial AABB reduction (reuses workgroup storage — ZERO extra shared memory!)
  var bmin_x = 1.0e9; var bmin_y = 1.0e9; var bmin_z = 1.0e9;
  var bmax_x = -1.0e9; var bmax_y = -1.0e9; var bmax_z = -1.0e9;
  var sl_cnt = 0.0;
  for (var i = tid; i < cap; i = i + 64u) {
    let p = particles[i];
    if (p.pos_m.w <= 0.0) { continue; }
    let mt = mpm_meta[i];
    if (p.c0_mf.w > 1.5 || (mt.flags & 32u) != 0u) { continue; }
    bmin_x = min(bmin_x, p.pos_m.x);
    bmin_y = min(bmin_y, p.pos_m.y);
    bmin_z = min(bmin_z, p.pos_m.z);
    bmax_x = max(bmax_x, p.pos_m.x);
    bmax_y = max(bmax_y, p.pos_m.y);
    bmax_z = max(bmax_z, p.pos_m.z);
    sl_cnt += 1.0;
  }
  sh_act[tid] = bmin_x; sh_molt_cnt[tid] = bmin_y; sh_frac_cnt[tid] = bmin_z;
  sh_mass[tid] = bmax_x; sh_molt_mass[tid] = bmax_y; sh_max_t[tid] = bmax_z;
  sh_max_dmg[tid] = sl_cnt;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_act[tid] = min(sh_act[tid], sh_act[tid + s]);
      sh_molt_cnt[tid] = min(sh_molt_cnt[tid], sh_molt_cnt[tid + s]);
      sh_frac_cnt[tid] = min(sh_frac_cnt[tid], sh_frac_cnt[tid + s]);
      sh_mass[tid] = max(sh_mass[tid], sh_mass[tid + s]);
      sh_molt_mass[tid] = max(sh_molt_mass[tid], sh_molt_mass[tid + s]);
      sh_max_t[tid] = max(sh_max_t[tid], sh_max_t[tid + s]);
      sh_max_dmg[tid] += sh_max_dmg[tid + s];
    }
    workgroupBarrier();
  }
  if (tid == 0u) {
    metrics_out[24] = sh_act[0];
    metrics_out[25] = sh_molt_cnt[0];
    metrics_out[26] = sh_frac_cnt[0];
    metrics_out[27] = sh_mass[0];
    metrics_out[28] = sh_molt_mass[0];
    metrics_out[29] = sh_max_t[0];
    metrics_out[30] = sh_max_dmg[0];
    metrics_out[31] = 0.0;
  }
}
`,Tt=`
${A}
${w}
${S}
${N}
${x}
${v}
${ht}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(4) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(5) var<storage, read_write> em_cells: array<UnifiedEmCell>;
@group(0) @binding(6) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(7) var<storage, read> ws_mats: array<WorkshopMatRow>;

@compute @workgroup_size(64)
fn mpm_couple_em_mhd(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  var p = particles[pi];
  if (p.pos_m.w <= 0.0) { return; }
  let fx = i32(floor((p.pos_m.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x)));
  let fy = i32(floor((p.pos_m.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y)));
  let fz = i32(floor((p.pos_m.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z)));
  if (fx < 0 || fy < 0 || fz < 0 || fx >= i32(fgrid.dims.x) || fy >= i32(fgrid.dims.y) || fz >= i32(fgrid.dims.z)) {
    return;
  }
  let cidx = (u32(fz) * fgrid.dims.y + u32(fy)) * fgrid.dims.x + u32(fx);
  let ec = em_cells[cidx];
  let mt = mpm_meta[pi];
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  var t_p = max(1.9, p.c2_t.w);
  let t_pl_k = clamp(ec.te_ti.y * 11604.518, 1.9, 3.0e9);
  if (ec.te_ti.z > 1.0e16 && t_pl_k > t_p) {
    t_p = mix(t_p, t_pl_k, clamp(mp.origin_dt.w * 8.0, 0.0, 0.45));
    p.c2_t.w = t_p;
  }
  let j_vec = ec.j_eta.xyz;
  let j_mag = length(j_vec);
  let b_vec = ec.b_psi.xyz;
  if (t_p > 3500.0 || j_mag > 100.0 || length(b_vec) > 0.25) {
    let vc = vox[cidx];
    var fus_f = vc.fus_fuel;
    var fus_e = vc.fus_ext;
    if (mp.spawn_cfg.z > 0u) {
      let ws_mid = min(mt.mat_id, max(1u, arrayLength(&ws_mats)) - 1u);
      let wm = ws_mats[ws_mid];
      if (wm.fus.w > 0.0) {
        if (fus_f.w <= 0.0) {
          fus_f = wm.fus;
        } else {
          fus_f = vec4<f32>(0.5 * (fus_f.xyz + wm.fus.xyz), max(fus_f.w, wm.fus.w));
        }
      }
      fus_e = max(fus_e, wm.fus2);
    }
    let pb_p = fus_e.y * fus_e.z;
    let has_fuel_v = (fus_f.w > 0.0 && (fus_f.x + fus_f.y + fus_f.z) > 1.0e-4) || (pb_p > 1.0e-4);
    if (has_fuel_v) {
      let ti_ev_p = clamp(max(5.0, t_p / 11604.518), 5.0, 3.0e5);
      let ne_ref_p = select(1.0e8, fus_f.w, fus_f.w > 0.0);
      let hot_b_p = smoothstep(5.0e4, 2.0e6, t_p);
      let ne_p = mix(
        clamp(ne_ref_p * 1.0e20 * 2.5e-9, 5.0e19, 4.0e20),
        clamp(ne_ref_p * 1.0e20 * 1.0e-5, 1.0e20, 5.0e22),
        hot_b_p
      );
      if (ti_ev_p > ec.te_ti.y || ne_p > ec.te_ti.z) {
        var fcode_m = ec.te_ti.w;
        if (fcode_m < 0.5) {
          let qd_m = u32(round(clamp(fus_f.x, 0.0, 1.0) * 100.0));
          let qt_m = u32(round(clamp(fus_f.y, 0.0, 1.0) * 100.0));
          let qh_m = u32(round(clamp(fus_f.z, 0.0, 1.0) * 100.0));
          let qpb_m = min(7u, u32(round(clamp(pb_p * 140.0, 0.0, 7.0))));
          fcode_m = f32(qd_m + qt_m * 128u + qh_m * 16384u + qpb_m * 2097152u);
        }
        em_cells[cidx].te_ti = vec4<f32>(
          max(ec.te_ti.x, ti_ev_p),
          max(ec.te_ti.y, ti_ev_p),
          max(ec.te_ti.z, ne_p),
          fcode_m
        );
      }
    }
  }
  if (j_mag <= 1.0 && ec.te_ti.z <= 1.0e16) {
    particles[pi] = p;
    return;
  }

  let mat = materials[mat_id];
  let rho0 = max(50.0, mat.mech.x);
  var sig_eff = max(0.0, mat.em.x);
  if (t_p > 3500.0) {
    let t_ev = max(0.3, t_p / 11604.518);
    sig_eff = max(sig_eff, clamp(1400.0 * t_ev * sqrt(t_ev), 0.0, 5.0e6));
  }
  if (ec.te_ti.z > 1.0e16 && ec.te_ti.x >= 1.0) {
    sig_eff = max(sig_eff, 1.0 / max(1.0e-10, ec.j_eta.w));
  }
  if (sig_eff <= 1.0) {
    particles[pi] = p;
    return;
  }

  let dt = max(1.0e-6, mp.origin_dt.w);
  let is_pinned = ((mt.flags & 1u) != 0u) && (p.c0_mf.w < 0.55);
  if (!is_pinned && j_mag > 1.0 && length(b_vec) > 1.0e-5) {
    let a_l = clamp(cross(j_vec, b_vec) / rho0, vec3<f32>(-5000.0), vec3<f32>(5000.0));
    p.vel_v0 = vec4<f32>(p.vel_v0.xyz + a_l * dt, p.vel_v0.w);
  }
  // Ohmic Joule heating P_ohm = eta * |J|^2 into particle temperature / Stefan enthalpy
  let eta_p = min(1.0 / sig_eff, max(1.0e-10, ec.j_eta.w));
  let q_ohm = min(5.0e10, eta_p * dot(j_vec, j_vec));
  let cp_m = max(120.0, mat.thermo.z);
  let dt_ohm = clamp((q_ohm / (rho0 * cp_m)) * dt, 0.0, 2.5e4);
  if (dt_ohm > 0.0) {
    let t_next = clamp(t_p + dt_ohm, 1.9, 3.0e9);
    p.c2_t.w = t_next;
    let t_melt = max(250.0, mat.thermo.x);
    let t_boil = max(t_melt + 100.0, mat.thermo.y);
    if (t_next > t_boil && p.c0_mf.w < 1.5) {
      p.c0_mf.w = clamp(p.c0_mf.w + (dt_ohm * cp_m) / max(2.0e5, mat.phase.y), 0.0, 2.0);
    } else if (t_next > t_melt && p.c0_mf.w < 1.0) {
      p.c0_mf.w = clamp(p.c0_mf.w + (dt_ohm * cp_m) / max(2.0e4, mat.phase.x), 0.0, 1.0);
    }
  }
  particles[pi] = p;
}
`,Et=new WeakMap;function Dt(e,t={}){if(t?.backend===`eshkol-v2`&&(t?.wgslSource||t?.emitterMod&&t?.eskSource)){let n=t.mode||(typeof t.wgslSource==`string`&&t.wgslSource.includes(`// === MODULE: sse1_cell_reduce_p2g ===`)?`sse1`:`standalone`);return ne(e,{...t,mode:n})}let n=e.device,r=Array.isArray(t.after)?[...t.after]:[],i={substeps:Math.max(4,Math.min(64,Math.trunc(Number(t.substeps)||20))),massRefKg:Math.max(1e-4,Number(t.massRefKg)||10),floorYM:Number.isFinite(t.floorYM)?t.floorYM:e.mpmGrid.domainMinM[1],muFriction:Number.isFinite(t.muFriction)?Math.max(0,t.muFriction):.45,velDragS1:Number.isFinite(t.velDragS1)?Math.max(0,t.velDragS1):.12,fluidFsiDragCd:Number.isFinite(t.fluidFsiDragCd)?Math.max(0,t.fluidFsiDragCd):1.15,fluidFsiMaxAccelMs2:Number.isFinite(t.fluidFsiMaxAccelMs2)?Math.max(10,t.fluidFsiMaxAccelMs2):120,ambientTempK:Number.isFinite(t.ambientTempK)?Math.max(1.9,t.ambientTempK):Math.max(1.9,e.ambientTempK),extHeatFluxWM2:Number.isFinite(t.extHeatFluxWM2)?Math.max(0,t.extHeatFluxWM2):0,extHeatAreaM2:Number.isFinite(t.extHeatAreaM2)?Math.max(0,t.extHeatAreaM2):0,extHeatThickM:Number.isFinite(t.extHeatThickM)?Math.max(.001,t.extHeatThickM):.025,coolHWM2K:Number.isFinite(t.coolHWM2K)?Math.max(0,t.coolHWM2K):0,coolSinkTempK:Number.isFinite(t.coolSinkTempK)?Math.max(1.9,t.coolSinkTempK):400,nucHeatScale:Number.isFinite(t.nucHeatScale)?Math.max(0,t.nucHeatScale):1,fluidCoolHWM3K:Number.isFinite(t.fluidCoolHWM3K)?Math.max(0,t.fluidCoolHWM3K):0,useFluidCoolingForExt:!!t.useFluidCoolingForExt,enableShellSpawning:t.enableShellSpawning!==!1,spawnRoleMask:Number.isFinite(t.spawnRoleMask)?Math.trunc(t.spawnRoleMask)>>>0:4294967295,xpbdIters:Number.isFinite(t.xpbdIters)?Math.max(0,Math.min(12,Math.trunc(t.xpbdIters))):4,obsCylCenterX:Number.isFinite(t.obsCylCenterX)?t.obsCylCenterX:0,obsCylCenterZ:Number.isFinite(t.obsCylCenterZ)?t.obsCylCenterZ:0,obsCylRMax:Number.isFinite(t.obsCylRMax)?Math.max(0,t.obsCylRMax):0,obsCylYMax:Number.isFinite(t.obsCylYMax)?t.obsCylYMax:0,body0InitProlate:!!t.body0InitProlate,body0ProlateXY:t.body0ProlateXY===void 0?!!t.body0InitProlate:!!t.body0ProlateXY,body0ProlateZY:t.body0ProlateZY===void 0?!!t.body0InitProlate:!!t.body0ProlateZY,interactMode:0,interactPosX:0,interactPosY:0,interactPosZ:0,interactPowerW:0,interactRadiusM:.45,rigidBodyCount:Math.max(0,Math.trunc(Number(t.rigidBodyCount)||0)),rigidSubCount:Math.max(0,Math.trunc(Number(t.rigidSubCount)||0)),emCouplingActive:!!t.emCouplingActive,velScaleMS:Number.isFinite(Number(t.velScaleMS))&&Number(t.velScaleMS)>0?Number(t.velScaleMS):1},o=!!(t.rigidBodiesBuf&&t.rigidSubsBuf&&i.rigidBodyCount>0),s=!!(e.hasSolidVoxels&&e.solidVoxelBuf&&e.wrenchBuf&&t.rigidBodiesBuf&&i.rigidBodyCount>0),c=!!(e.hasEm&&e.emBufA&&e.hasSolidVoxels&&e.solidVoxelBuf),l=n.createBuffer({label:`${e.label}-mpm-params`,size:224,usage:k.UNIFORM|k.COPY_DST}),u=n.createBuffer({label:`${e.label}-mpm-metrics`,size:128,usage:k.STORAGE|k.COPY_SRC}),d=n.createBuffer({label:`${e.label}-mpm-metrics-read`,size:128,usage:k.MAP_READ|k.COPY_DST}),f=Et.get(n);if(!f){let e=n.createShaderModule({label:`ulg-mpm-spawn`,code:_t}),t=n.createShaderModule({label:`ulg-mpm-grid`,code:vt}),r=n.createShaderModule({label:`ulg-mpm-p2g`,code:bt}),i=n.createShaderModule({label:`ulg-mpm-g2p`,code:xt}),a=n.createShaderModule({label:`ulg-mpm-xpbd`,code:St}),o=n.createShaderModule({label:`ulg-mpm-melt-field`,code:Ct}),s=n.createShaderModule({label:`ulg-mpm-reduce`,code:wt}),c=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),l=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),u=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),d=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}}]}),p=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),m=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),h=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),g=n.createComputePipeline({label:`ulg-mpm-spawn-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[c]}),compute:{module:e,entryPoint:`mpm_spawn_from_shells`}}),_=n.createPipelineLayout({bindGroupLayouts:[l]}),v=n.createComputePipeline({label:`ulg-mpm-clear-grid`,layout:_,compute:{module:t,entryPoint:`mpm_clear_grid`}}),y=n.createComputePipeline({label:`ulg-mpm-update-grid`,layout:_,compute:{module:t,entryPoint:`mpm_grid_update`}}),b=n.createComputePipeline({label:`ulg-mpm-p2g-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[u]}),compute:{module:r,entryPoint:`mpm_p2g`}}),x=n.createComputePipeline({label:`ulg-mpm-g2p-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[d]}),compute:{module:i,entryPoint:`mpm_g2p`}}),S=n.createComputePipeline({label:`ulg-mpm-reduce-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[p]}),compute:{module:s,entryPoint:`mpm_reduce_metrics`}}),C=n.createPipelineLayout({bindGroupLayouts:[m]}),w=n.createComputePipeline({label:`ulg-mpm-xpbd-clear`,layout:C,compute:{module:a,entryPoint:`mpm_xpbd_clear_dx`}}),T=n.createComputePipeline({label:`ulg-mpm-xpbd-bonds`,layout:C,compute:{module:a,entryPoint:`mpm_xpbd_bonds`}}),E=n.createComputePipeline({label:`ulg-mpm-xpbd-apply`,layout:C,compute:{module:a,entryPoint:`mpm_xpbd_apply`}}),D=n.createPipelineLayout({bindGroupLayouts:[h]});f={spawnBgl:c,gridBgl:l,p2gBgl:u,g2pBgl:d,redBgl:p,xpbdBgl:m,meltBgl:h,spawnPipe:g,clearGridPipe:v,updateGridPipe:y,p2gPipe:b,g2pPipe:x,redPipe:S,xpbdClearPipe:w,xpbdBondsPipe:T,xpbdApplyPipe:E,meltClearPipe:n.createComputePipeline({label:`ulg-mpm-melt-clear`,layout:D,compute:{module:o,entryPoint:`mpm_clear_melt_field`}}),meltSplatPipe:n.createComputePipeline({label:`ulg-mpm-melt-splat`,layout:D,compute:{module:o,entryPoint:`mpm_splat_melt_field`}}),spawnRigidBgl:null,spawnRigidPipe:null,spawnSubPipe:null,coupleRigidBgl:null,coupleRigidPipe:null},Et.set(n,f)}let{spawnBgl:p,gridBgl:m,p2gBgl:h,g2pBgl:g,redBgl:_,xpbdBgl:v,meltBgl:y,spawnPipe:b,clearGridPipe:x,updateGridPipe:S,p2gPipe:C,g2pPipe:w,redPipe:T,xpbdClearPipe:E,xpbdBondsPipe:D,xpbdApplyPipe:O,meltClearPipe:A,meltSplatPipe:j}=f,M=n.createBindGroup({layout:p,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:e.solidNodesBuf}},{binding:3,resource:{buffer:e.solidElemsBuf}},{binding:4,resource:{buffer:e.mpmSpawnStateBuf}},{binding:5,resource:{buffer:e.mpmHeaderBuf}},{binding:6,resource:{buffer:e.mpmParticlesBuf}},{binding:7,resource:{buffer:e.mpmMetaBuf}}]}),N=null,ee=null,te=null;if(o){if(!f.spawnRigidPipe){let e=n.createShaderModule({label:`ulg-mpm-spawn-rigid`,code:gt}),t=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),r=n.createPipelineLayout({bindGroupLayouts:[t]});f.spawnRigidBgl=t,f.spawnRigidPipe=n.createComputePipeline({label:`ulg-mpm-spawn-rigid-pipe`,layout:r,compute:{module:e,entryPoint:`mpm_spawn_melted_rigid`}}),f.spawnSubPipe=n.createComputePipeline({label:`ulg-mpm-spawn-sub-pipe`,layout:r,compute:{module:e,entryPoint:`mpm_spawn_fractured_subs`}})}N=f.spawnRigidPipe,ee=f.spawnSubPipe,te=n.createBindGroup({layout:f.spawnRigidBgl,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:t.rigidBodiesBuf}},{binding:3,resource:{buffer:t.rigidSubsBuf}},{binding:4,resource:{buffer:e.mpmHeaderBuf}},{binding:5,resource:{buffer:e.mpmParticlesBuf}},{binding:6,resource:{buffer:e.mpmMetaBuf}},{binding:7,resource:{buffer:e.mpmGeomBuf}}]})}let P=null,re=null,ie=null,F=-1,ae=()=>{if(!P)return null;let r=e.treeEpoch||0;if(ie&&F===r)return ie;let i=e.schroederFieldTree;return ie=n.createBindGroup({layout:P,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:i?i.getLevelHeaderBinding(0):{buffer:e.gridHeaderBuf}},{binding:2,resource:{buffer:e.mpmGridBuf}},{binding:3,resource:i?i.getLevelSolidVoxelBinding(0):{buffer:e.solidVoxelBuf}},{binding:4,resource:{buffer:t.rigidBodiesBuf}},{binding:5,resource:{buffer:e.wrenchBuf}}]}),F=r,ie};if(s){if(!f.coupleRigidPipe){let e=n.createShaderModule({label:`ulg-mpm-couple-rigid`,code:yt}),t=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});f.coupleRigidBgl=t,f.coupleRigidPipe=n.createComputePipeline({label:`ulg-mpm-couple-rigid-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[t]}),compute:{module:e,entryPoint:`mpm_couple_rigid_voxels`}})}P=f.coupleRigidBgl,re=f.coupleRigidPipe,ae()}let oe=!!t.workshopMatBuf,I=!oe&&c?n.createBuffer({label:`${e.label}-mpm-dummy-ws-mat`,size:192,usage:k.STORAGE|k.COPY_DST}):null,L=t.workshopMatBuf||I,se=globalThis.__ulgMpmEmCouplePipeCache||=new WeakMap,R=null,ce=null,le=null,ue=-1,de=()=>{if(!R)return null;let t=e.treeEpoch||0;if(le&&ue===t)return le;let r=e.schroederFieldTree;return le=n.createBindGroup({layout:R,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:r?r.getLevelHeaderBinding(0):{buffer:e.gridHeaderBuf}},{binding:2,resource:{buffer:e.materialBuf}},{binding:3,resource:{buffer:e.mpmParticlesBuf}},{binding:4,resource:{buffer:e.mpmMetaBuf}},{binding:5,resource:r?r.getLevelEmBinding(0):{buffer:e.emBufA}},{binding:6,resource:r?r.getLevelSolidVoxelBinding(0):{buffer:e.solidVoxelBuf}},{binding:7,resource:{buffer:L}}]}),ue=t,le};if(c){let e=se.get(n);if(!e){let t=n.createShaderModule({label:`ulg-mpm-couple-em-wgsl`,code:Tt}),r=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]});e={coupleEmBgl:r,coupleEmPipe:n.createComputePipeline({label:`ulg-mpm-couple-em-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:t,entryPoint:`mpm_couple_em_mhd`}})},se.set(n,e)}R=e.coupleEmBgl,ce=e.coupleEmPipe,de()}let fe=n.createBindGroup({layout:m,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:e.mpmGridBuf}}]}),z=n.createBindGroup({layout:_,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:e.mpmParticlesBuf}},{binding:2,resource:{buffer:e.mpmMetaBuf}},{binding:3,resource:{buffer:u}}]}),B=new Map,V=-1;function H(){let t=e.treeEpoch||0;V!==t&&(B.clear(),V=t);let r=e.fluidPing,i=B.get(r);if(!i){let t=e.schroederFieldTree;i=n.createBindGroup({layout:h,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:e.mpmParticlesBuf}},{binding:3,resource:{buffer:e.mpmMetaBuf}},{binding:4,resource:{buffer:e.mpmGridBuf}},{binding:5,resource:t?t.getLevelHeaderBinding(0):{buffer:e.gridHeaderBuf}},{binding:6,resource:t?t.getLevelFluidBinding(0,e.fluidPing):{buffer:e.fluidReadBuf}}]}),B.set(r,i)}return i}let U=n.createBindGroup({layout:v,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:e.mpmParticlesBuf}},{binding:3,resource:{buffer:e.mpmMetaBuf}},{binding:4,resource:{buffer:e.mpmBondsBuf}},{binding:5,resource:{buffer:e.mpmXpbdAccumBuf}}]}),W=n.createBindGroup({layout:y,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:e.mpmParticlesBuf}},{binding:2,resource:{buffer:e.mpmMetaBuf}},{binding:3,resource:{buffer:e.mpmMeltFieldBuf}}]}),G=new Map,pe=-1;function me(){let t=e.treeEpoch||0;pe!==t&&(G.clear(),pe=t);let r=`${e.fluidPing}_${e.neutronPing}`,i=G.get(r);if(!i){let t=e.schroederFieldTree;i=n.createBindGroup({layout:g,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:t?t.getLevelHeaderBinding(0):{buffer:e.gridHeaderBuf}},{binding:2,resource:{buffer:e.materialBuf}},{binding:3,resource:{buffer:e.mpmGridBuf}},{binding:4,resource:{buffer:e.mpmParticlesBuf}},{binding:5,resource:{buffer:e.mpmMetaBuf}},{binding:6,resource:t?t.getLevelFluidBinding(0,e.fluidPing):{buffer:e.fluidReadBuf}},{binding:7,resource:t?t.getLevelNeutronBinding(0,e.neutronPing===0?`A`:`B`):{buffer:e.neutronReadBuf}},{binding:8,resource:{buffer:e.plasmaExhaustBuf}}]}),G.set(r,i)}return i}let K=new ArrayBuffer(224),q=new Uint32Array(K),J=new Float32Array(K);function he(t){let r=Math.max(1e-5,(Number(t)||.04)/i.substeps);q[0]=e.mpmGrid.nx>>>0,q[1]=e.mpmGrid.ny>>>0,q[2]=e.mpmGrid.nz>>>0,q[3]=e.mpmGrid.nodeCount>>>0,q[4]=e.mpmCapacity>>>0,q[5]=(i.enableShellSpawning&&e.hasSolid?e.solidElemCount:0)>>>0,q[6]=+!!e.hasFluid,q[7]=+!!e.hasNeutrons,J[8]=e.mpmGrid.domainMinM[0],J[9]=e.mpmGrid.domainMinM[1],J[10]=e.mpmGrid.domainMinM[2],J[11]=r,J[12]=e.mpmGrid.dx,J[13]=e.mpmGrid.dy,J[14]=e.mpmGrid.dz,J[15]=e.gravityY,J[16]=i.massRefKg,J[17]=i.floorYM,J[18]=i.muFriction,J[19]=i.velDragS1,J[20]=i.fluidFsiDragCd,J[21]=i.fluidFsiMaxAccelMs2,J[22]=i.velScaleMS,J[23]=0,J[24]=0,J[25]=0,J[26]=0,J[27]=i.ambientTempK,J[28]=i.extHeatFluxWM2,J[29]=i.extHeatThickM,J[30]=i.coolHWM2K,J[31]=i.coolSinkTempK,J[32]=i.nucHeatScale,J[33]=Math.max(0,Number(i.extHeatAreaM2)||0),J[34]=i.fluidCoolHWM3K,J[35]=+!!i.useFluidCoolingForExt,q[36]=i.spawnRoleMask>>>0,q[37]=i.substeps>>>0,q[38]=+!!oe,q[39]=0,J[40]=i.obsCylCenterX,J[41]=i.obsCylCenterZ,J[42]=i.obsCylRMax,J[43]=i.obsCylYMax,q[44]=(e.mpmMeltGrid?.nx??32)>>>0,q[45]=(e.mpmMeltGrid?.ny??32)>>>0,q[46]=(e.mpmMeltGrid?.nz??32)>>>0,q[47]=(e.mpmBondCount||0)>>>0,J[48]=i.interactPosX,J[49]=i.interactPosY,J[50]=i.interactPosZ,J[51]=i.interactMode,J[52]=i.interactPowerW,J[53]=i.interactRadiusM,J[54]=i.rigidBodyCount,J[55]=i.rigidSubCount,n.queue.writeBuffer(l,0,K)}let Y={hasReadback:!1,activeCount:0,moltenCount:0,fracturedCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,body0MassKg:0,body0Com:[0,0,0],body0Vel:[0,0,0],body0TiltZRad:0,body0TiltXRad:0,body0TiltRad:0,body0VarXX:0,body0VarYY:0,body0VarXY:0,body1FracturedCount:0,body2FracturedCount:0,body3MoltenMassKg:0,solidLiquidCount:0,boundsMinM:null,boundsMaxM:null},ge=!1,X=!1;function _e(e){let t=Math.max(0,e[9]),n=0,r=0,a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0;if(t>1e-4){n=e[10]/t,r=e[11]/t,a=e[12]/t,o=e[13]/t,s=e[14]/t,c=e[15]/t,f=Math.max(0,e[16]/t),p=Math.max(0,e[17]/t),m=e[18]/t;let h=Math.max(0,e[19]/t),g=e[20]/t,_=i.body0ProlateXY?-1:1,v=i.body0ProlateZY?-1:1,y=_*(f-p),b=v*(h-p);Math.hypot(2*m,y)>.001*Math.max(.001,f+p)&&(l=.5*Math.atan2(_*2*m,y)),Math.hypot(2*g,b)>.001*Math.max(.001,h+p)&&(u=.5*Math.atan2(-v*2*g,b)),d=Math.min(Math.PI*.5,Math.max(Math.abs(l),Math.abs(u)))}return{hasReadback:!0,activeCount:Math.round(e[0]),moltenCount:Math.round(e[1]),fracturedCount:Math.round(e[2]),totalMassKg:e[3],moltenMassKg:e[4],maxTempK:e[5],maxDamage:e[6],maxEqPlastic:e[7],kineticEnergyJ:e[8],body0MassKg:t,body0Com:[n,r,a],body0Vel:[o,s,c],body0TiltZRad:l,body0TiltXRad:u,body0TiltRad:d,body0VarXX:f,body0VarYY:p,body0VarXY:m,body1FracturedCount:Math.round(e[21]),body2FracturedCount:Math.round(e[22]),body3MoltenMassKg:e[23],solidLiquidCount:Math.round(e[30]||0),boundsMinM:(e[30]||0)>.5&&Number.isFinite(e[24])?[e[24],e[25],e[26]]:null,boundsMaxM:(e[30]||0)>.5&&Number.isFinite(e[27])?[e[27],e[28],e[29]]:null}}return Object.freeze({id:st,spatialAuthority:a.CANONICAL_SS_EPOCH,after:r,isActive:e=>!!(e.hasMpm&&e.mpmCapacity>0),setParams(e={}){if(!(!e||typeof e!=`object`)){for(let[t,n]of Object.entries(e))if(!(!(t in i)||n===void 0))if(typeof i[t]==`boolean`)i[t]=!!n;else{let e=Number(n);if(!Number.isFinite(e))continue;t===`substeps`?i[t]=Math.max(4,Math.min(64,Math.trunc(e))):t===`xpbdIters`?i[t]=Math.max(0,Math.min(12,Math.trunc(e))):t===`massRefKg`?i[t]=Math.max(1e-4,e):t===`spawnRoleMask`?i[t]=Math.trunc(e)>>>0:t===`extHeatThickM`?i[t]=Math.max(.001,e):t===`fluidFsiMaxAccelMs2`?i[t]=Math.max(10,e):t===`ambientTempK`||t===`coolSinkTempK`?i[t]=Math.max(1.9,e):t===`muFriction`||t===`velDragS1`||t===`fluidFsiDragCd`||t===`obsCylRMax`||t===`extHeatFluxWM2`||t===`coolHWM2K`||t===`nucHeatScale`||t===`fluidCoolHWM3K`?i[t]=Math.max(0,e):i[t]=e}e.body0InitProlate!==void 0&&(e.body0ProlateXY===void 0&&(i.body0ProlateXY=i.body0InitProlate),e.body0ProlateZY===void 0&&(i.body0ProlateZY=i.body0InitProlate))}},prepareStep(e,t){X||he(t)},encodeStep(e,t,n,{readTelemetry:r=!1}={}){if(X||!t.hasMpm||t.mpmCapacity<=0)return null;let a=Math.max(1,Math.ceil(t.mpmCapacity/64)),o=Math.max(1,Math.ceil(t.mpmGrid.nodeCount/64)),s=t.mpmBondCount||0,c=s>0?Math.max(1,Math.ceil(s/64)):0,l=Math.max(1,Math.ceil((t.mpmMeltGrid?.voxelCount||32768)/64)),f=H(),p=me(),m=re?ae():null,h=ce&&i.emCouplingActive?de():null,g=e.beginComputePass({label:`${t.label}-mpm-step`});i.enableShellSpawning&&t.hasSolid&&t.solidElemCount>0&&(g.setPipeline(b),g.setBindGroup(0,M),g.dispatchWorkgroups(Math.max(1,Math.ceil(t.solidElemCount/64)))),N&&te&&i.rigidBodyCount>0&&(g.setPipeline(N),g.setBindGroup(0,te),g.dispatchWorkgroups(Math.max(1,Math.ceil(i.rigidBodyCount/64)))),ee&&te&&i.rigidSubCount>0&&(g.setPipeline(ee),g.setBindGroup(0,te),g.dispatchWorkgroups(Math.max(1,Math.ceil(i.rigidSubCount/64))));for(let e=0;e<i.substeps;e+=1)if(ce&&h&&(g.setPipeline(ce),g.setBindGroup(0,h),g.dispatchWorkgroups(a)),g.setPipeline(x),g.setBindGroup(0,fe),g.dispatchWorkgroups(o),g.setPipeline(C),g.setBindGroup(0,f),g.dispatchWorkgroups(a),g.setPipeline(S),g.setBindGroup(0,fe),g.dispatchWorkgroups(o),re&&m&&i.rigidBodyCount>0&&(g.setPipeline(re),g.setBindGroup(0,m),g.dispatchWorkgroups(o)),g.setPipeline(w),g.setBindGroup(0,p),g.dispatchWorkgroups(a),s>0&&i.xpbdIters>0)for(let e=0;e<i.xpbdIters;e+=1)g.setPipeline(E),g.setBindGroup(0,U),g.dispatchWorkgroups(a),g.setPipeline(D),g.setBindGroup(0,U),g.dispatchWorkgroups(c),g.setPipeline(O),g.setBindGroup(0,U),g.dispatchWorkgroups(a);g.setPipeline(A),g.setBindGroup(0,W),g.dispatchWorkgroups(l),g.setPipeline(j),g.setBindGroup(0,W),g.dispatchWorkgroups(a);let _=!!(r&&!ge&&d.mapState===`unmapped`);return _&&(g.setPipeline(T),g.setBindGroup(0,z),g.dispatchWorkgroups(1)),g.end(),_?(ge=!0,e.copyBufferToBuffer(u,0,d,0,128),async()=>{try{if(X)return Y;if(await d.mapAsync(GPUMapMode.READ),X){try{d.unmap()}catch{}return Y}let e=new Float32Array(d.getMappedRange().slice(0));return d.unmap(),Y=_e(e),Y}catch{try{d.mapState===`mapped`&&d.unmap()}catch{}return Y}finally{ge=!1}}):null},getTelemetry:()=>({...Y}),dispose(){if(!X){X=!0,B.clear(),G.clear();for(let e of[l,u,d])try{e.destroy()}catch{}if(I)try{I.destroy()}catch{}}}})}var Ot=`unified-mpm-fsi-obstruction`,kt=`
${S}
${v}

@group(0) @binding(0) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read_write> fsi_coup: array<atomic<i32>>;

@compute @workgroup_size(64)
fn mpm_couple_fsi_obstruction(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= arrayLength(&particles)) { return; }
  let p = particles[pi];
  if (p.pos_m.w <= 0.0) { return; }
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  // Only coherent solid MPM mass throttles breached shell openings; molten or shattered debris flows freely!
  if (melt_f >= 0.50 || dmg >= 0.90) { return; }

  let fnx = fgrid.dims.x;
  let fny = fgrid.dims.y;
  let fnz = fgrid.dims.z;
  let fdx = max(1.0e-4, fgrid.spacing_g.x);
  let fdy = max(1.0e-4, fgrid.spacing_g.y);
  let fdz = max(1.0e-4, fgrid.spacing_g.z);
  let r_vis = max(0.02, p.f2_r.w);

  // Rasterize coherent solid MPM volume fraction (vol0 / V_cell) into open FVM cells (tot_t <= 0)
  // so the 3D compressible FVM solver physically deflects fluid jets around moving solid bodies (2-way FSI!).
  let fx = (p.pos_m.x - fgrid.origin_dt.x) / fdx;
  let fy = (p.pos_m.y - fgrid.origin_dt.y) / fdy;
  let fz = (p.pos_m.z - fgrid.origin_dt.z) / fdz;
  if (fx < 0.0 || fy < 0.0 || fz < 0.0 || fx >= f32(fnx) || fy >= f32(fny) || fz >= f32(fnz)) { return; }

  let ix = min(fnx - 1u, u32(floor(fx)));
  let iy = min(fny - 1u, u32(floor(fy)));
  let iz = min(fnz - 1u, u32(floor(fz)));
  let cell_idx = (iz * fny + iy) * fnx + ix;
  let b = cell_idx * 4u;
  let tot_t = atomicLoad(&fsi_coup[b + 2u]);
  // Never overwrite thin-shell barrier cells (tot_t > 0); only obstruct open fluid cells (tot_t <= 0)!
  if (tot_t <= 0i) {
    let v_cell = max(1.0e-5, fdx * fdy * fdz);
    let vol_milli = clamp(i32(round(1000.0 * max(1.0e-5, p.vel_v0.w) / v_cell)), 1i, 900i);
    atomicStore(&fsi_coup[b + 2u], -1000i);
    atomicAdd(&fsi_coup[b + 1u], vol_milli);
  }
}
`;function At(e,{after:t=[]}={}){let{device:n}=e,r=n.createShaderModule({label:`${e.label}-mpm-fsi-obs`,code:kt}),i=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),o=n.createComputePipeline({label:`${e.label}-mpm-fsi-obs-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[i]}),compute:{module:r,entryPoint:`mpm_couple_fsi_obstruction`}}),s=n.createBindGroup({layout:i,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:e.mpmParticlesBuf}},{binding:2,resource:{buffer:e.fsiCellCouplingBuf}}]});return Object.freeze({id:Ot,spatialAuthority:a.CANONICAL_SS_EPOCH,after:Object.freeze([...t]),isActive:e=>!!(e.hasMpm&&e.mpmCapacity>0&&e.hasFluid&&e.hasSolid),encodeStep(e,t){if(!t.hasMpm||t.mpmCapacity<=0||!t.hasFluid||!t.hasSolid)return null;let n=e.beginComputePass({label:`${t.label}-mpm-fsi-obs`});return n.setPipeline(o),n.setBindGroup(0,s),n.dispatchWorkgroups(Math.max(1,Math.ceil(t.mpmCapacity/64))),n.end(),null},dispose(){}})}var jt=`ulg2.eshkol-facilities-operators.v2`,$={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128};function Mt(e,t){if(typeof e!=`string`||!e.length)throw TypeError(`[${t}] Eshkol-emitted wgslSource required`);if(/@workgroup_size\s*\(\s*1\s*(?:,\s*1\s*(?:,\s*1\s*)?)?\)/.test(e))throw Error(`[${t}] Forbidden single-thread workgroup kernel detected`)}async function Nt(e,t,n,r,i){let a=e.createCommandEncoder();a.copyBufferToBuffer(t.ulg_gpu_arena_get(n),0,t.ulg_gpu_arena_get(r),0,i),e.queue.submit([a.finish()]);let o=t.ulg_gpu_arena_get(r);await o.mapAsync(GPUMapMode.READ);let s=new Float32Array(o.getMappedRange().slice(0));return o.unmap(),s}function Pt(e,{nCells:t=256,dx:n=1/256,gamma:r=1.4,bcMode:i=0,rhoFloor:a=1e-6,pFloor:o=1e-6,wgslSource:s}={}){if(!e)throw TypeError(`[ulg2-fvm-hllc] GPUDevice required`);Mt(s,`ulg2-fvm-hllc`);let c=m(e),l=[],u=$.STORAGE|$.COPY_SRC|$.COPY_DST,d=$.UNIFORM|$.COPY_DST,f=(e,t,n)=>{let r=c.ulg_gpu_arena_alloc(e,t,n);return l.push(r),r},p=Math.max(1,Math.ceil(t/64)),h=c.ulg_gpu_pipeline_compile(s,`fvm_hllc_muscl_step`),g=c.ulg_gpu_pipeline_compile(s,`fvm_conserved_reduce_pass1`),_=c.ulg_gpu_pipeline_compile(s,`fvm_conserved_reduce_pass2`),v=f(48,d,`fvm-params`),y=f(t*16,u,`fvm-uA`),b=f(t*16,u,`fvm-uB`),x=f(p*16,u,`fvm-partials`),S=f(t*16,$.MAP_READ|$.COPY_DST,`fvm-u-read`),C=f(16,$.MAP_READ|$.COPY_DST,`fvm-m-read`),w=c.ulg_gpu_bind_group_create(h,[[0,v],[1,y],[2,b]]),T=c.ulg_gpu_bind_group_create(h,[[0,v],[1,b],[2,y]]),E=c.ulg_gpu_bind_group_create(g,[[0,v],[1,y],[3,x]]),D=c.ulg_gpu_bind_group_create(g,[[0,v],[1,b],[3,x]]),O=c.ulg_gpu_bind_group_create(_,[[0,v],[3,x]]),k=0;function A(e){let s=new ArrayBuffer(48),c=new Uint32Array(s),l=new Float32Array(s);return c[0]=t>>>0,c[1]=p>>>0,c[2]=i>>>0,c[3]=0,l[4]=e,l[5]=n,l[6]=r,l[7]=a,l[8]=o,new Uint8Array(s)}function j(e){k=0,c.ulg_gpu_arena_write(y,e)}async function M({dt:n=.001,steps:r=1,readState:i=!0}={}){c.ulg_gpu_arena_write(v,A(n));let a=[];for(let e=0;e<r;e++)a.push([h,k===0?w:T,p,1,1]),k=1-k;a.push([g,k===0?E:D,p,1,1]),a.push([_,O,1,1,1]);let o=c.ulg_gpu_encoder_begin(`fvm-hllc-step`);c.ulg_gpu_dispatch_pass(o,a,`fvm-hllc-pass`),c.ulg_gpu_submit(o);let s=await Nt(e,c,x,C,16),l=i?await Nt(e,c,k===0?y:b,S,t*16):null;return{totalMass:s[0],totalMomentum:s[1],totalEnergy:s[2],minPressure:s[3],state:l,hasWorkgroupSize1:!1}}return{schema:jt,operatorId:`fvm-hllc-muscl`,nCells:t,uploadState:j,step:M,destroy(){c.ulg_gpu_destroy_owned(l)}}}var Ft=Object.freeze({D:[1.8,1.35,1.05,.85,.55,.35],sigT:[.16,.22,.28,.34,.45,.62],nuSigF:[.012,.008,.015,.032,.075,.195],chi:[.58,.32,.08,.02,0,0],beta:[215e-6,.001424,.001274,.002568,748e-6,273e-6],lambda:[.0124,.0305,.111,.301,1.14,3.01],invV:[5e-10,2e-9,1e-8,5e-8,2e-7,45e-7]});function It(e=Ft){let t=new Float32Array(78);for(let n=0;n<6;n++)t[n*4+0]=e.D[n],t[n*4+1]=e.sigT[n],t[n*4+2]=e.nuSigF[n],t[n*4+3]=e.chi[n],t[24+n*6+n]=e.sigT[n]*.55,n+1<6&&(t[24+n*6+(n+1)]=e.sigT[n]*.38),t[60+n]=e.beta[n],t[66+n]=e.lambda[n],t[72+n]=e.invV[n];return t}function Lt(e,{nCells:t=64,dx:n=5,bcMode:r=0,xs:i=Ft,wgslSource:a}={}){if(!e)throw TypeError(`[ulg2-nuc-6g] GPUDevice required`);Mt(a,`ulg2-nuc-6g`);let o=m(e),s=[],c=$.STORAGE|$.COPY_SRC|$.COPY_DST,l=$.UNIFORM|$.COPY_DST,u=(e,t,n)=>{let r=o.ulg_gpu_arena_alloc(e,t,n);return s.push(r),r},d=Math.max(1,Math.ceil(t/64)),f=o.ulg_gpu_pipeline_compile(a,`neutronics_init_outer_state`),p=o.ulg_gpu_pipeline_compile(a,`neutronics_6group_sn_step`),h=o.ulg_gpu_pipeline_compile(a,`neutronics_update_outer_state`),g=o.ulg_gpu_pipeline_compile(a,`neutronics_fission_reduce_pass1`),_=o.ulg_gpu_pipeline_compile(a,`neutronics_fission_reduce_pass2`),v=u(32,l,`nuc6-params`),y=u(320,c,`nuc6-xs`),b=u(t*6*4,c,`nuc6-phiA`),x=u(t*6*4,c,`nuc6-phiB`),S=u(t*6*4,c,`nuc6-prec`),C=u(t*4,c,`nuc6-fiss`),w=u((d+1)*16,c,`nuc6-part`),T=u(16,$.MAP_READ|$.COPY_DST,`nuc6-m-read`),E=new Float32Array(80);E.set(It(i)),o.ulg_gpu_arena_write(y,E);let D=i.beta.reduce((e,t)=>e+t,0),O=o.ulg_gpu_bind_group_create(f,[[0,v],[1,y],[2,b],[5,C],[6,w]]),k=o.ulg_gpu_bind_group_create(f,[[0,v],[1,y],[2,x],[5,C],[6,w]]),A=o.ulg_gpu_bind_group_create(p,[[0,v],[1,y],[2,b],[3,x],[4,S],[5,C],[6,w]]),j=o.ulg_gpu_bind_group_create(p,[[0,v],[1,y],[2,x],[3,b],[4,S],[5,C],[6,w]]),M=o.ulg_gpu_bind_group_create(h,[[0,v],[1,y],[3,b],[4,S],[5,C],[6,w]]),N=o.ulg_gpu_bind_group_create(h,[[0,v],[1,y],[3,x],[4,S],[5,C],[6,w]]),ee=o.ulg_gpu_bind_group_create(g,[[0,v],[1,y],[3,b],[4,S],[5,C],[6,w]]),te=o.ulg_gpu_bind_group_create(g,[[0,v],[1,y],[3,x],[4,S],[5,C],[6,w]]),ne=o.ulg_gpu_bind_group_create(_,[[0,v],[6,w]]),P=0;function re({dt:e=.01,kEff:i=1,transientMode:a=0}={}){let o=new ArrayBuffer(32),s=new Uint32Array(o),c=new Float32Array(o);return s[0]=t>>>0,s[1]=d>>>0,s[2]=r>>>0,s[3]=a>>>0,c[4]=n,c[5]=e,c[6]=i,c[7]=D,new Uint8Array(o)}function ie({phiInit:e,precursorsInit:n=null}={}){P=0,o.ulg_gpu_arena_write(b,e),o.ulg_gpu_arena_write(S,n||new Float32Array(t*6))}async function F({sweeps:t=12,outerIters:n=null,innerSweeps:r=null,dt:i=.01,kEff:a=1,transientMode:s=0}={}){o.ulg_gpu_arena_write(v,re({dt:i,kEff:a,transientMode:s}));let c=[];if(c.push([f,P===0?O:k,d,1,1]),s===0){let e=Math.max(1,r??Math.min(4,Math.max(1,t))),i=Math.max(1,n??Math.max(1,Math.floor(t/e)));for(let t=0;t<i;t++){for(let t=0;t<e;t++)c.push([p,P===0?A:j,d,1,1]),P=1-P;c.push([g,P===0?ee:te,d,1,1]),c.push([_,ne,1,1,1]),c.push([h,P===0?M:N,d,1,1])}}else{let e=Math.max(1,t);for(let t=0;t<e;t++)c.push([p,P===0?A:j,d,1,1]),P=1-P;c.push([h,P===0?M:N,d,1,1]),c.push([g,P===0?ee:te,d,1,1]),c.push([_,ne,1,1,1])}let l=o.ulg_gpu_encoder_begin(`nuc-6g-step`);o.ulg_gpu_dispatch_pass(l,c,`nuc-6g-pass`),o.ulg_gpu_submit(l);let u=await Nt(e,o,w,T,16);return{totalFissionRate:u[0],kEff:u[1],totalFlux:u[2],totalPrecursors:u[3],hasWorkgroupSize1:!1}}return{schema:jt,operatorId:`neutronics-6group-sn`,nCells:t,uploadState:ie,step:F,destroy(){o.ulg_gpu_destroy_owned(s)}}}function Rt(e,{nCells:t=64,wgslSource:n}={}){if(!e)throw TypeError(`[ulg2-chem-ros2] GPUDevice required`);Mt(n,`ulg2-chem-ros2`);let r=m(e),i=[],a=$.STORAGE|$.COPY_SRC|$.COPY_DST,o=$.UNIFORM|$.COPY_DST,s=(e,t,n)=>{let a=r.ulg_gpu_arena_alloc(e,t,n);return i.push(a),a},c=Math.max(1,Math.ceil(t/64)),l=r.ulg_gpu_pipeline_compile(n,`chem_rosenbrock2_step`),u=s(80,o,`chem-params`),d=s(t*16,a,`chem-spec0`),f=s(t*16,a,`chem-spec1`),p=s(t*16,a,`chem-elem`),h=s(t*16,$.MAP_READ|$.COPY_DST,`chem-s0-read`),g=s(t*16,$.MAP_READ|$.COPY_DST,`chem-s1-read`),_=s(t*16,$.MAP_READ|$.COPY_DST,`chem-el-read`),v=r.ulg_gpu_bind_group_create(l,[[0,u],[1,d],[2,f],[3,p]]);function y(e,t){r.ulg_gpu_arena_write(d,e),r.ulg_gpu_arena_write(f,t)}async function b({dt:n=.05,nSubsteps:i=50,tempK:a=1400,r0:o=[1e8,.5,15e3,1e-4],r1:s=[5e9,0,12e3,.002],r2:m=[2e7,.5,16e3,.25]}={}){let y=new ArrayBuffer(80),b=new Uint32Array(y),x=new Float32Array(y);b[0]=t>>>0,b[1]=i>>>0,x[4]=n,x[5]=a,x.set(o,8),x.set(s,12),x.set(m,16),r.ulg_gpu_arena_write(u,new Uint8Array(y));let S=r.ulg_gpu_encoder_begin(`chem-ros2-step`);return r.ulg_gpu_dispatch_pass(S,[[l,v,c,1,1]],`chem-ros2-pass`),r.ulg_gpu_submit(S),{spec0:await Nt(e,r,d,h,t*16),spec1:await Nt(e,r,f,g,t*16),elements:await Nt(e,r,p,_,t*16),hasWorkgroupSize1:!1}}return{schema:jt,operatorId:`chem-rosenbrock2`,nCells:t,uploadSpecies:y,step:b,destroy(){r.ulg_gpu_destroy_owned(i)}}}function zt(e,{nParticles:t=256,wgslSource:n}={}){if(!e)throw TypeError(`[ulg2-accel-vb] GPUDevice required`);Mt(n,`ulg2-accel-vb`);let r=m(e),i=[],a=$.STORAGE|$.COPY_SRC|$.COPY_DST,o=$.UNIFORM|$.COPY_DST,s=(e,t,n)=>{let a=r.ulg_gpu_arena_alloc(e,t,n);return i.push(a),a},c=Math.max(1,Math.ceil(t/64)),l=r.ulg_gpu_pipeline_compile(n,`accel_vay_boris_step`),u=r.ulg_gpu_pipeline_compile(n,`accel_beam_reduce_pass1`),d=r.ulg_gpu_pipeline_compile(n,`accel_beam_reduce_pass2`),f=s(64,o,`accel-params`),p=s(t*16,a,`accel-pos`),h=s(t*16,a,`accel-ugam`),g=s(c*16,a,`accel-part`),_=s(t*16,$.MAP_READ|$.COPY_DST,`accel-u-read`),v=s(16,$.MAP_READ|$.COPY_DST,`accel-m-read`),y=r.ulg_gpu_bind_group_create(l,[[0,f],[1,p],[2,h]]),b=r.ulg_gpu_bind_group_create(u,[[0,f],[1,p],[2,h],[3,g]]),x=r.ulg_gpu_bind_group_create(d,[[0,f],[3,g]]);function S(e,t){r.ulg_gpu_arena_write(p,e),r.ulg_gpu_arena_write(h,t)}async function C({dt:n=1e-8,nSubsteps:i=200,pusherMode:a=0,eField:o=[0,0,0],bField:s=[0,0,8.33],cLight:p=299792458}={}){if(!(Number.isFinite(p)&&p>0))throw RangeError(`[ulg2-accel-vb] cLight must be finite and > 0`);let m=new ArrayBuffer(64),S=new Uint32Array(m),C=new Float32Array(m);S[0]=t>>>0,S[1]=c>>>0,S[2]=a>>>0,S[3]=i>>>0,C[4]=n,C[5]=p,C[6]=1/(p*p),C[7]=0,C[8]=o[0],C[9]=o[1],C[10]=o[2],C[11]=0,C[12]=s[0],C[13]=s[1],C[14]=s[2],C[15]=0,r.ulg_gpu_arena_write(f,new Uint8Array(m));let w=r.ulg_gpu_encoder_begin(`accel-vb-step`);r.ulg_gpu_dispatch_pass(w,[[l,y,c,1,1],[u,b,c,1,1],[d,x,1,1,1]],`accel-vb-pass`),r.ulg_gpu_submit(w);let T=await Nt(e,r,g,v,16),E=await Nt(e,r,h,_,t*16),D=Math.max(1,T[3]),O=1/(p*p),k=0;for(let e=0;e<t;e++){let t=E[4*e+0],n=E[4*e+1],r=E[4*e+2],i=(t*t+n*n+r*r)*O;k+=i/(1+Math.sqrt(1+i))}return{meanGamma:T[0]/D,meanGammaMinus1:k/Math.max(1,t),meanR2:T[1]/D,meanUMag:T[2]/D,uGamma:E,hasWorkgroupSize1:!1}}return{schema:jt,operatorId:`accel-vay-boris`,nParticles:t,uploadBeam:S,step:C,destroy(){r.ulg_gpu_destroy_owned(i)}}}var Bt=`ulg2.helmholtz-phase-eos.v2`,Vt=Object.freeze({R_g:461.52,c_v:1400,T_ref:300,a0:907,a1:-150,b0:9e-4,b1:-15e-5,w_mix:22e3,p_cav_min:2500,p_cav_onset:5e4,k_floor:1e5}),Ht={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128};function Ut({V:e,T:t,X:n=.25},r=Vt){let i=Number(e),a=Number(t),o=Number(n);if(!Number.isFinite(i)||!Number.isFinite(a)||!Number.isFinite(o))return{F:NaN,P_raw:NaN,P_reg:NaN,S:NaN,e_int:NaN,mu_X:NaN,dPdV_raw:NaN,dPdV_reg:NaN,dPdT:NaN,dSdV:NaN,maxwellErr:NaN,vOnset:NaN,cavitating:!1,K_reg:NaN,c2_reg:NaN};let s={...Vt,...r},c=Math.min(.999999999,Math.max(1e-9,o)),l=s.a0+s.a1*c,u=Math.max(1e-9,s.b0+s.b1*c),d=u*1.0002,f=Math.max(i,d),p=Math.max(a,1),m=e=>s.R_g*p/(e-u)-l/(e*e),h=e=>-(s.R_g*p)/((e-u)*(e-u))+2*l/(e*e*e),g=-s.R_g*p*Math.log(f-u)-l/f-s.c_v*p*Math.log(p/s.T_ref)+s.R_g*p*(c*Math.log(c)+(1-c)*Math.log(1-c))+s.w_mix*c*(1-c),_=s.R_g*Math.log(f-u)+s.c_v*(Math.log(p/s.T_ref)+1)-s.R_g*(c*Math.log(c)+(1-c)*Math.log(1-c)),v=g+p*_,y=s.R_g*p*s.b1/(f-u)-s.a1/f+s.R_g*p*Math.log(c/(1-c))+s.w_mix*(1-2*c),b=s.R_g/(f-u),x=s.R_g/(f-u),S=Math.abs(b-x),C=3*u,w=1/0,T=!1;if(l>0&&(-C*h(C)<=s.k_floor||m(C)<=s.p_cav_onset))if(!(-d*h(d)>s.k_floor&&m(d)>s.p_cav_onset))w=d,T=!0;else{let e=d,t=C;for(let n=0;n<52;n++){let n=.5*(e+t);-n*h(n)>s.k_floor&&m(n)>s.p_cav_onset?e=n:t=n}w=e}let E=m(f),D=h(f),O=T||f>w;if(O){let e=m(w),t=Math.max(-h(w),s.k_floor/w),n=Math.min(s.p_cav_min,e-Math.max(1,.05*Math.abs(e))),r=Math.max(e-n,1),i=Math.max(f-w,0),a=1+t/r*i;E=n+r/a,D=-t/(a*a)}let k=-f*D,A=f*k;return{F:g,P_raw:m(f),P_reg:E,S:_,e_int:v,mu_X:y,dPdV_raw:h(f),dPdV_reg:D,dPdT:b,dSdV:x,maxwellErr:S,vOnset:w,cavitating:O,K_reg:k,c2_reg:A}}function Wt(e,{maxCount:t=4096,params:n=Vt,wgslSource:r}={}){if(!e)throw TypeError(`[ulg2-helmholtz-eos] GPUDevice required`);if(typeof r!=`string`||!r.length)throw TypeError(`[ulg2-helmholtz-eos] Eshkol-emitted wgslSource required`);if(/@workgroup_size\s*\(\s*1\s*(?:,\s*1\s*(?:,\s*1\s*)?)?\)/.test(r))throw Error(`[ulg2-helmholtz-eos] Forbidden single-thread workgroup kernel detected`);let i=m(e),a=[],o=Ht.STORAGE|Ht.COPY_SRC|Ht.COPY_DST,s=Ht.UNIFORM|Ht.COPY_DST,c=(e,t,n)=>{let r=i.ulg_gpu_arena_alloc(e,t,n);return a.push(r),r},l=i.ulg_gpu_pipeline_compile(r,`helmholtz_eos_eval_batch`),u=c(64,s,`hel-params`),d=c(t*16,o,`hel-state`),f=c(t*16,o,`hel-thermo`),p=c(t*16,o,`hel-diag`),h=c(t*16,Ht.MAP_READ|Ht.COPY_DST,`hel-thermo-read`),g=c(t*16,Ht.MAP_READ|Ht.COPY_DST,`hel-diag-read`),_=i.ulg_gpu_bind_group_create(l,[[0,u],[1,d],[2,f],[3,p]]),v={...Vt,...n};async function y(n,r=null){let a=Math.floor(n.length/4);if(a<1||a>t)throw RangeError(`[ulg2-helmholtz-eos] batch count ${a} outside [1, ${t}]`);let o=r?{...v,...r}:v,s=new ArrayBuffer(64),c=new Uint32Array(s),m=new Float32Array(s);c[0]=a>>>0,m[4]=o.R_g,m[5]=o.c_v,m[6]=o.T_ref,m[7]=o.a0,m[8]=o.a1,m[9]=o.b0,m[10]=o.b1,m[11]=o.w_mix,m[12]=o.p_cav_min,m[13]=o.p_cav_onset,m[14]=o.k_floor,m[15]=0,i.ulg_gpu_arena_write(u,new Uint8Array(s)),i.ulg_gpu_arena_write(d,n);let y=Math.ceil(a/64),b=i.ulg_gpu_encoder_begin(`helmholtz-eos-eval`);i.ulg_gpu_dispatch_pass(b,[[l,_,y,1,1]],`helmholtz-eos-pass`),i.ulg_gpu_submit(b);let x=a*16,S=e.createCommandEncoder();S.copyBufferToBuffer(i.ulg_gpu_arena_get(f),0,i.ulg_gpu_arena_get(h),0,x),S.copyBufferToBuffer(i.ulg_gpu_arena_get(p),0,i.ulg_gpu_arena_get(g),0,x),e.queue.submit([S.finish()]);let C=i.ulg_gpu_arena_get(h);await C.mapAsync(GPUMapMode.READ);let w=new Float32Array(C.getMappedRange(0,x).slice(0));C.unmap();let T=i.ulg_gpu_arena_get(g);await T.mapAsync(GPUMapMode.READ);let E=new Float32Array(T.getMappedRange(0,x).slice(0));return T.unmap(),{count:a,thermo:w,diag:E,hasWorkgroupSize1:!1}}return{schema:Bt,maxCount:t,evaluateBatch:y,destroy(){i.ulg_gpu_destroy_owned(a)}}}var Gt=`unified-compressible-multiphase-fvm`,Kt=Object.freeze({id:`eshkol-fvm-hllc-muscl-helmholtz-eos@2`,schema:jt,eosSchema:Bt,targetModules:Object.freeze([`ulg-core/operators/facilitiesOperatorsGpu.js`,`ulg-core/operators/helmholtzPhaseEosGpu.js`]),capabilities:Object.freeze([`hllc-approximate-riemann-solver`,`muscl-hancock-vanleer-tvd`,`positivity-preserving-rho-p`,`helmholtz-phase-eos-c1-cavitation`])}),qt=`
${S}
${M}

struct FvmParams {
  // x = sub_dt (s), y = visc_pa_s, z = k_cond_w_mk, w = rxn_mode (0=none, 1=coal_comb, 2=zr_steam)
  p0: vec4<f32>,
  // x = wall_bc_mask (bit0=closed_x, bit1=closed_y, bit2=closed_z, bit3=open_top_outflow, bit4=twin_loop_midplane, bit5=boiling_dnb, bit6=open_sky_top),
  // y = hx_left_h_w_m3k (<0 uses p3.z), z = hx_right_h_w_m3k (<0 uses p3.z), w = outlet_p_pa
  p1: vec4<f32>,
  // x = velocity_cfl_cap, y = darcy_drag_s, z = pump_accel_y_ms2 (applied to aux.y >= 1.5 core cells), w = rxn_supply_kg_m3s
  p2: vec4<f32>,
  // x = hx_core_h_w_m3k (core HX on aux.y >= 1.5), y = hx_sink_temp_k, z = hx_h_w_m3k (port aux.y == 1.0), w = q_vol_scale (< 0 means 1.0)
  p3: vec4<f32>,
  // x = port1_mass_rate_kg_m3s (H2O open-port extraction/injection on aux.y in (0.5, 1.5)),
  // y = port2_mass_rate_kg_m3s (H2O subcooled liquid feed on aux.y >= 1.5), z = feed_temp_k,
  // w = outlet_open_frac (top steam-header orifice open-area fraction in (0, 1]; <= 0 defaults to 1.0!)
  p4: vec4<f32>,
  // x = port1_left_mass_rate_kg_m3s (< 0 uses p4.x), y = port1_right_mass_rate_kg_m3s (< 0 uses p4.x),
  // z = eshkol_closures_enabled (> 0.5 enabled; 0.0 analytic A/B bypass), w reserved
  p5: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> fp: FvmParams;
@group(0) @binding(2) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
// fsi_coup[idx]: x = quantized q_wall (0.1 W/m^3), y = intact shell tri count, z = total shell tri count, w = Zr-shell area*1000
@group(0) @binding(4) var<storage, read> fsi_coup: array<vec4<i32>>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>; // 4 vec4s = 64 B
@group(0) @binding(6) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(7) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${Q({tableName:`eshkol_rf_table`,receiptName:`eshkol_receipt`})}

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn eval_cell_eos(
  cons0: vec4<f32>,
  cons1: vec4<f32>,
  aux_w: f32,
  mode_f: f32,
  rec: ptr<function, EshkolLocalReceipt>
) -> vec4<f32> {
  let rho = max(0.02, cons0.x);
  let u = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(u, u);
  let e_int = max(1.0e3, (cons1.x - ke) / rho);
  let mode = u32(round(mode_f));
  let rxn_m = u32(round(fp.p0.w));
  if (mode == 0u) {
    // Single Unified Strictly-Monotone Zero-Cliff Clausius-Clapeyron Dalton EOS across ALL mode=0 cells
    // (H2O liquid/2-phase/steam/supercritical + O2/N2/CO2 non-condensables + Baker-Just H2 + solid C),
    // accelerated by Eshkol 1-D/2-D Chebyshev closures with fail-closed analytic fallback & debt receipts!
    let rho_solid_c = select(0.0, max(0.0, cons1.y), rxn_m == 1u);
    let rho_nc = max(0.0, cons1.z + select(0.0, max(0.0, cons1.w), rxn_m == 1u));
    let rho_h2 = select(0.0, max(0.0, cons1.w), rxn_m == 2u);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2 - rho_solid_c);
    let eshkol_on = fp.p5.z > 0.5;
    return eshkol_eval_unified_h2o_dalton_eos(
      rho_h2o,
      rho_nc,
      rho_h2,
      rho_solid_c,
      max(100.0, rho * e_int),
      eshkol_on,
      rec
    );
  } else if (mode == 2u) {
    return eval_flibe_salt_eos(rho, e_int, cons1.z);
  }
  // Mode 1: Multi-species combustion/flue gas (N2/O2/CO2/H2O/H2) — Dalton mixture R_mix!
  let y_h2 = clamp(cons1.w / rho, 0.0, 1.0);
  let r_mix = mix(287.0, 4124.0, y_h2 * 0.25);
  return eval_ideal_gas_eos(rho, e_int, r_mix, 1.32);
}

fn eval_cell_sound_speed_fast(cons0: vec4<f32>, cons1: vec4<f32>, prim: vec4<f32>, mode_f: f32) -> f32 {
  let rho = max(0.02, cons0.x);
  let t_k = clamp(prim.y, 200.0, 3500.0);
  let mode = u32(round(mode_f));
  let rxn_m = u32(round(fp.p0.w));
  if (mode == 0u) {
    let rho_solid_c = select(0.0, max(0.0, cons1.y), rxn_m == 1u);
    let rho_nc = max(0.0, cons1.z + select(0.0, max(0.0, cons1.w), rxn_m == 1u));
    let rho_h2 = select(0.0, max(0.0, cons1.w), rxn_m == 2u);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2 - rho_solid_c);
    return eval_h2o_dalton_sound_speed_fast(rho_h2o, rho_nc, rho_h2, t_k, prim.z);
  } else if (mode == 2u) {
    let rho_ar = clamp(cons1.z, 0.0, rho);
    let rho_ref = max(1200.0, 2413.0 - 0.488 * t_k);
    let c_salt = sqrt(2.0e7 / rho_ref);
    let c_ar = sqrt(1.66 * 208.13 * t_k);
    let y_ar = clamp(rho_ar / rho, 0.0, 1.0);
    return mix(c_salt, c_ar, clamp(y_ar * 20.0, 0.0, 1.0));
  }
  let y_h2 = clamp(cons1.w / rho, 0.0, 1.0);
  let r_mix = mix(287.0, 4124.0, y_h2 * 0.25);
  return sqrt(1.32 * r_mix * t_k);
}

fn cell_open_frac(idx: u32, static_open: f32) -> f32 {
  let fc = fsi_coup[idx];
  if (fc.z > 0) {
    let intact_frac = clamp(f32(fc.y) / f32(fc.z), 0.0, 1.0);
    return clamp(1.0 - intact_frac, 0.0, 1.0);
  }
  if (fc.z < 0) {
    // True 2-way immersed-boundary solid MPM volume fraction in open fluid cells (fc.y / -fc.z);
    // sparse porous pin lattices (< 0.25 solid fill) remain hydraulically open while continuous solid
    // bodies (0.25..1.0 fill) throttle flow; sealed static walls (static_open == 0) stay strictly 0!
    let raw_solid = clamp(f32(fc.y) / f32(-fc.z), 0.0, 1.0);
    let solid_frac = clamp((raw_solid - 0.25) / 0.75, 0.0, 0.88);
    return clamp(static_open, 0.0, 1.0) * clamp(1.0 - solid_frac, 0.12, 1.0);
  }
  return clamp(static_open, 0.0, 1.0);
}

// Compute Rusanov (Local Lax-Friedrichs) exact conservative flux across a face along axis ax (0=X,1=Y,2=Z).
struct FaceFlux {
  f0: vec4<f32>,
  f1: vec4<f32>,
};

fn rusanov_face_flux(
  cL: UnifiedFluidCell,
  cR: UnifiedFluidCell,
  openL: f32,
  openR: f32,
  ax: u32,
  d_ax: f32,
  visc: f32,
  k_th: f32,
  p_wall_self: f32,
  dt: f32
) -> FaceFlux {
  let eos_mode_f = u32(round(grid.mode_p.x));
  // Pure solid FLiBe crystal barrier (f_liq == 0) stops convective mixing while allowing Fourier conduction;
  // cover-gas cells naturally have f_liq == 1.0 from eval_flibe_salt_eos.
  let wall_open_f = clamp(min(openL, openR), 0.0, 1.0);
  let liq_gate = select(1.0, min(cL.prim.z, cR.prim.z), eos_mode_f == 2u);
  let open_f = clamp(wall_open_f * liq_gate, 0.0, 1.0);

  let rhoL = max(0.02, cL.cons0.x);
  let rhoR = max(0.02, cR.cons0.x);
  let uL = cL.cons0.yzw / rhoL;
  let uR = cR.cons0.yzw / rhoR;
  let pL = cL.prim.x;
  let pR = cR.prim.x;
  let tL = cL.prim.y;
  let tR = cR.prim.y;
  let eL = cL.cons1.x;
  let eR = cR.cons1.x;

  // Exact true Rusanov TVD wave speed: lam = |u| + c_sound via O(1) bit-exact sound-speed evaluator!
  let cL_s = eval_cell_sound_speed_fast(cL.cons0, cL.cons1, cL.prim, grid.mode_p.x);
  let cR_s = eval_cell_sound_speed_fast(cR.cons0, cR.cons1, cR.prim, grid.mode_p.x);
  let c_max = max(cL_s, cR_s);

  var unL = uL.x; var unR = uR.x;
  if (ax == 1u) { unL = uL.y; unR = uR.y; }
  else if (ax == 2u) { unL = uL.z; unR = uR.z; }

  let u_mag = max(abs(unL), abs(unR));
  let lam = u_mag + c_max;

  var p_vecL = vec3<f32>(0.0);
  var p_vecR = vec3<f32>(0.0);
  if (ax == 0u) { p_vecL.x = pL; p_vecR.x = pR; }
  else if (ax == 1u) { p_vecL.y = pL; p_vecR.y = pR; }
  else { p_vecL.z = pL; p_vecR.z = pR; }

  // Open-face Rusanov convective + pressure flux
  let fl0 = vec4<f32>(cL.cons0.x * unL, cL.cons0.yzw * unL + p_vecL);
  let fr0 = vec4<f32>(cR.cons0.x * unR, cR.cons0.yzw * unR + p_vecR);
  let fl1 = vec4<f32>((eL + pL) * unL, cL.cons1.yzw * unL);
  let fr1 = vec4<f32>((eR + pR) * unR, cR.cons1.yzw * unR);

  let f_open0 = 0.5 * (fl0 + fr0) - 0.5 * lam * (cR.cons0 - cL.cons0);
  let f_open1 = 0.5 * (fl1 + fr1) - 0.5 * lam * (cR.cons1 - cL.cons1);

  // Blocked (solid-shell) face: exact one-sided specular pressure p_wall_self so sealed walls
  // NEVER leak pressure into exterior ambient air; shell Op 2 reacts exact (p_in - p_out) * A!
  var pw_vec = vec3<f32>(0.0);
  if (ax == 0u) { pw_vec.x = p_wall_self; }
  else if (ax == 1u) { pw_vec.y = p_wall_self; }
  else { pw_vec.z = p_wall_self; }
  let f_wall0 = vec4<f32>(0.0, pw_vec);
  let f_wall1 = vec4<f32>(0.0);

  // Viscous momentum diffusion & strictly conservative Fourier heat conduction (telescoping F_plus(L) === F_minus(R)!)
  // Pure material thermal conductivity k_th with ZERO facility-specific or eos_mode overrides!
  let visc_flux = -visc * (uR - uL) / max(1e-4, d_ax) * open_f;
  // Block direct fluid-to-fluid Fourier conduction across intact solid shell walls (wall_open_f < 0.01),
  // while preserving conduction through solid FLiBe freeze-plug crystals (wall_open_f == 1.0, liq_gate == 0.0)!
  let cond_flux = -k_th * (tR - tL) / max(1e-4, d_ax) * select(1.0, 0.0, wall_open_f < 0.01);

  var out: FaceFlux;
  out.f0 = mix(f_wall0, f_open0, open_f) + vec4<f32>(0.0, visc_flux);
  out.f1 = mix(f_wall1, f_open1, open_f) + vec4<f32>(cond_flux, 0.0, 0.0, 0.0);
  // In Baker-Just cladding oxidation mode (rxn_mode == 2), cons1.y is stationary solid ZrO2 bound to fuel cladding!
  if (u32(round(fp.p0.w)) == 2u) {
    out.f1.y = 0.0;
  }
  return out;
}

@compute @workgroup_size(64)
fn step_compressible_fvm(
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
  let nx = grid.dims.x;
  let ny = grid.dims.y;
  let nz = grid.dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);

  let c0 = cells_in[idx];
  let open0 = cell_open_frac(idx, c0.prim.w);
  let dt = max(1e-8, fp.p0.x);
  let visc = max(0.0, fp.p0.y);
  let k_th = max(0.0, fp.p0.z);
  let dx = grid.spacing_g.x;
  let dy = grid.spacing_g.y;
  let dz = grid.spacing_g.z;
  let bc_mask = u32(round(fp.p1.x));

  var d_cons0 = vec4<f32>(0.0);
  var d_cons1 = vec4<f32>(0.0);

  // ---- X faces (ix-1/2 and ix+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (ix > 0u) {
      let iL = cidx(ix - 1u, iy, iz);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 1u) != 0u) {
      cL.cons0.y = -c0.cons0.y;
    }
    var cR = c0;
    var oR = open0;
    if (ix + 1u < nx) {
      let iR = cidx(ix + 1u, iy, iz);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
    } else if ((bc_mask & 1u) != 0u) {
      cR.cons0.y = -c0.cons0.y;
    }
    if ((bc_mask & 16u) != 0u) {
      // Symmetric twin-loop hydraulic midplane partition inside pressurized core:
      // both cells sharing ix = nx/2 agree iff BOTH have aux.y > 0.5 (exact telescopic conservation!).
      if (ix == (nx / 2u) && c0.aux.y > 0.5 && cL.aux.y > 0.5) { oL = 0.0; }
      if (ix + 1u == (nx / 2u) && c0.aux.y > 0.5 && cR.aux.y > 0.5) { oR = 0.0; }
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 0u, dx, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 0u, dx, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dx);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dx);
  }

  // ---- Y faces (iy-1/2 and iy+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (iy > 0u) {
      let iL = cidx(ix, iy - 1u, iz);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 2u) != 0u) {
      cL.cons0.z = -c0.cons0.z;
    }
    var cR = c0;
    var oR = open0;
    if (iy + 1u < ny) {
      let iR = cidx(ix, iy + 1u, iz);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
      if ((bc_mask & 8u) != 0u && c0.aux.y > 0.5 && cR.aux.y < 0.5 && oR < 0.01) {
        // Pressurized core riser-to-steam-drum header orifice while the upper biological shield cap is intact;
        // once FSI overpressure ruptures the cap (oR >= 0.01), exact conservative Rusanov blowdown erupts into the hall!
        let p_out = max(1000.0, fp.p1.w);
        cR.cons0 = vec4<f32>(c0.cons0.x, c0.cons0.y, max(0.0, c0.cons0.z), c0.cons0.w);
        cR.cons1 = c0.cons1;
        cR.prim = vec4<f32>(p_out, c0.prim.y, c0.prim.z, 1.0);
        oR = select(1.0, clamp(fp.p4.w, 0.005, 1.0), fp.p4.w > 0.0);
      }
    } else if ((bc_mask & 8u) != 0u && c0.aux.y > 0.5) {
      // Subsonic/choked Riemann pressure-regulated steam-drum header BC (Toro 2009):
      // zero-gradient (rho, E) gives exact zero spurious flux at P == p_out, while finite
      // riser-pipe orifice area outlet_open_frac (fp.p4.w) naturally chokes extreme boiling excursions!
      let p_out = max(1000.0, fp.p1.w);
      cR.cons0 = vec4<f32>(c0.cons0.x, c0.cons0.y, max(0.0, c0.cons0.z), c0.cons0.w);
      cR.cons1 = c0.cons1;
      cR.prim = vec4<f32>(p_out, c0.prim.y, c0.prim.z, 1.0);
      oR = select(1.0, clamp(fp.p4.w, 0.005, 1.0), fp.p4.w > 0.0);
    } else if ((bc_mask & 64u) != 0u) {
      // Open 1 atm ambient sky outflow at top of hall/plume domain (uses grid ambientPressurePa & ambientTempK)
      let p_out = max(1000.0, grid.mode_p.y);
      let t_out = max(250.0, grid.mode_p.z);
      let rho_out = max(0.05, p_out / (287.0 * t_out));
      let un_out = max(0.0, c0.cons0.z / max(0.02, c0.cons0.x));
      cR.cons0 = vec4<f32>(rho_out, 0.0, rho_out * un_out, 0.0);
      cR.cons1 = vec4<f32>(rho_out * (717.5 * t_out + 0.5 * un_out * un_out), 0.0, rho_out, 0.0);
      cR.prim = vec4<f32>(p_out, t_out, 1.0, 1.0);
      oR = 1.0;
    } else if ((bc_mask & 2u) != 0u) {
      cR.cons0.z = -c0.cons0.z;
    } else if ((bc_mask & 8u) != 0u) {
      // Consistent open atmospheric pressure ghost cell (reconstructs matching cons0 & cons1 with exact KE!)
      let p_out = max(1000.0, fp.p1.w);
      let t_out = max(250.0, grid.mode_p.z);
      let rho_out = max(0.05, p_out / (287.0 * t_out));
      let un_out = max(0.0, c0.cons0.z / max(0.02, c0.cons0.x));
      cR.cons0 = vec4<f32>(rho_out, 0.0, rho_out * un_out, 0.0);
      cR.cons1 = vec4<f32>(rho_out * (717.5 * t_out + 0.5 * un_out * un_out), 0.0, rho_out, 0.0);
      cR.prim = vec4<f32>(p_out, t_out, 1.0, 1.0);
      oR = 1.0;
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 1u, dy, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 1u, dy, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dy);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dy);
  }

  // ---- Z faces (iz-1/2 and iz+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (iz > 0u) {
      let iL = cidx(ix, iy, iz - 1u);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 4u) != 0u) {
      cL.cons0.w = -c0.cons0.w;
    }
    var cR = c0;
    var oR = open0;
    if (iz + 1u < nz) {
      let iR = cidx(ix, iy, iz + 1u);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
    } else if ((bc_mask & 4u) != 0u) {
      cR.cons0.w = -c0.cons0.w;
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 2u, dz, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 2u, dz, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dz);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dz);
  }

  // Conservative update (energy-conserving velocity cap preserves E_tot -> exact First Law!)
  var cons0_n = c0.cons0 + d_cons0;
  var cons1_n = c0.cons1 + d_cons1;
  cons0_n.x = max(0.02, cons0_n.x);
  let u_cap = max(20.0, fp.p2.x);
  let u_raw = cons0_n.yzw / cons0_n.x;
  let u_raw_mag = length(u_raw);
  if (u_raw_mag > u_cap) {
    cons0_n = vec4<f32>(cons0_n.x, (u_raw * (u_cap / u_raw_mag)) * cons0_n.x);
  }

  // Gravity + optional live core pump acceleration (balanced non-zero-curl toroidal circulation:
  // aux.y in [1.5, 2.25) = inner core upward riser +1.0*fp.p2.z; aux.y >= 2.25 = outer annular downcomer +0.35*fp.p2.z!)
  let gy = grid.spacing_g.w;
  let a_pump_y = select(0.0, select(fp.p2.z, 0.35 * fp.p2.z, c0.aux.y >= 2.25), c0.aux.y >= 1.5);
  let ay_tot = gy + a_pump_y;
  let u_mid = cons0_n.yzw / cons0_n.x;
  cons0_n.z = cons0_n.z + cons0_n.x * ay_tot * dt;
  cons1_n.x = cons1_n.x + cons0_n.x * ay_tot * u_mid.y * dt;

  // Volumetric heat sources: nuclear fission q_vol (Op 3), atomic shell FSI conjugate heat q_wall (Op 2),
  // & unconditionally stable exponential HX with fluid-specific cp + independent Left/Right MCP & Core HX!
  let fsi_q_w_m3 = f32(fsi_coup[idx].x) * 0.1;
  let q_scale = select(1.0, fp.p3.w, fp.p3.w >= 0.0);
  let eos_mode_c = u32(round(grid.mode_p.x));
  let cp_fluid = select(select(1005.0, FLIBE_CP_DERIVED, eos_mode_c == 2u), 4186.0, eos_mode_c == 0u);
  let rho_cp_est = max(1.0e3, cons0_n.x * cp_fluid);

  // Split HX channels cleanly (translation-invariant grid midpoint ix < nx/2, zero world-origin anchor!):
  //   aux.y in (0.25, 0.5) -> passive natural-convection dump-tank bayonet air cooling (eosMode == 2 FLiBe)
  //   aux.y in (0.5, 1.5)  -> port HX (RBMK left/right MCP loops or MSR Freeze Plug air blower or Loco steam dome)
  //   aux.y >= 1.5         -> MSR primary core HX (hx_core_h_w_m3k, distinct from Freeze Plug blower!)
  var hx_h_eff = 0.0;
  var hx_t_sink = fp.p3.y;
  if (c0.aux.y >= 1.5) {
    hx_h_eff = max(0.0, fp.p3.x);
  } else if (c0.aux.y > 0.5) {
    if (ix < (nx / 2u) && fp.p1.y >= 0.0) {
      hx_h_eff = fp.p1.y;
    } else if (ix >= (nx / 2u) && fp.p1.z >= 0.0) {
      hx_h_eff = fp.p1.z;
    } else {
      hx_h_eff = max(0.0, fp.p3.z);
    }
  } else if (eos_mode_c == 2u && c0.aux.y > 0.25) {
    // Passive natural-convection + radiative bayonet air cooling in subcritical Argon dump tank
    // (~3 MW/m^3 at 900 K -> cools drained salt steadily without prematurely freezing the active hot drain throat!)
    hx_h_eff = 6.0e3;
    hx_t_sink = 380.0;
  }
  // Physical Departure from Nucleate Boiling (DNB / CHF) enabled explicitly by wall_bc_mask bit 5 (32u):
  // dry steam (x > 0.65) transfers ~12% as much convective heat as boiling liquid water (0 effect on nominal x=18%!).
  if (eos_mode_c == 0u && (bc_mask & 32u) != 0u) {
    let dnb_fac = mix(1.0, 0.12, smoothstep(0.65, 0.98, c0.prim.z));
    hx_h_eff = hx_h_eff * dnb_fac;
  }
  let hx_rate = hx_h_eff / rho_cp_est;
  let hx_relax = 1.0 - exp(-min(40.0, hx_rate * dt));
  let hx_de = rho_cp_est * hx_relax * (hx_t_sink - c0.prim.y);
  let q_total_w_m3 = c0.aux.z * q_scale + fsi_q_w_m3;
  cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + q_total_w_m3 * dt + hx_de);

  // Direct cell-local Stoichiometric Arrhenius Chemistry (ZERO atomic mass violation!)
  let rxn_mode = u32(round(fp.p0.w));
  let t_cur = c0.prim.y;
  if (rxn_mode == 1u) {
    let in_firebox = c0.aux.w > 0.5;
    let allow_rxn = in_firebox || (eos_mode_c == 1u);
    // Strict mass-conserving firebox ashpan-to-chimney flue exchange & coal stoker feed:
    //   1) Flue CO2 vents up the Kylchap chimney at forced blastpipe turnover rate 6.0/s, replaced 1:1 by fresh O2/N2 draft
    //      so sum(C + O2/air + CO2) <= cons0.x ALWAYS holds!
    //   2) Coal stoker adds solid C into BOTH cons0.x (total mass) AND cons1.y (C species) + sensible enthalpy.
    if (in_firebox) {
      // Forced Kylchap blastpipe flue-gas turnover (6.0/s matches ~24 MWth stoichiometric air/CO2 draft on 5 m^2 grate!)
      let vent_f = 1.0 - exp(-min(20.0, 6.0 * dt));
      let dm_co2_out = max(0.0, cons1_n.w) * vent_f;
      cons1_n.w = max(0.0, cons1_n.w - dm_co2_out);
      cons1_n.z = max(0.0, cons1_n.z + dm_co2_out);
      if (fp.p2.w > 0.0) {
        // Real grate coal-bed headroom (0.50 kg/m^3 reactive char bed, independent of hot gas density!)
        let c_headroom = max(0.0, 0.50 - cons1_n.y);
        let dm_c_add = min(fp.p2.w * dt, c_headroom);
        cons0_n.x = cons0_n.x + dm_c_add;
        cons1_n.y = cons1_n.y + dm_c_add;
        cons1_n.x = cons1_n.x + dm_c_add * 717.5 * grid.mode_p.z;
      }
    }
    if (allow_rxn && t_cur > 720.0) {
      // Exact Field (1969) series chemical-kinetics + O2 boundary-layer diffusion resistance for Bituminous Coal:
      //   1 / k_eff = 1 / k_chem(T) + 1 / k_diff(T)
      // Zero reaction at cold 300 K; unconditionally stable diffusion-controlled Zone III across ALL cruise/high fire regimes!
      let k_chem = 1.2e5 * exp(-11500.0 / max(300.0, t_cur));
      let k_diff = 14.0 * sqrt(max(0.2, t_cur / 1500.0));
      let k_arr = (k_chem * k_diff) / max(1e-6, k_chem + k_diff);
      let avail_c = max(0.0, cons1_n.y);
      let avail_o2 = max(0.0, cons1_n.z);
      let dm_c = min(min(avail_c, avail_o2 * (12.011 / 31.998)), k_arr * avail_c * avail_o2 * dt);
      let dm_o2 = dm_c * (31.998 / 12.011);
      let dm_co2 = dm_c + dm_o2; // EXACT atomic mass conservation: dm_c + dm_o2 - dm_co2 == 0!
      cons1_n.y = max(0.0, cons1_n.y - dm_c);
      cons1_n.z = max(0.0, cons1_n.z - dm_o2);
      cons1_n.w = cons1_n.w + dm_co2;
      cons1_n.x = cons1_n.x + dm_c * 32.79e6;
    }
    // Physical flue convective residence loss (actual rho*cv, ZERO arbitrary 140 floor!) + Stefan-Boltzmann T^4
    // radiation to surrounding Belpaire water legs & firetubes + open-system atmospheric chimney/ashpan draft!
    if (in_firebox) {
      let cp_g = 717.5;
      let rho_cp_g = max(10.0, cons0_n.x * cp_g);
      let fb_relax = 1.0 - exp(-min(20.0, 0.65 * dt));
      let t_amb = max(250.0, grid.mode_p.z);
      let t2_c = t_cur * t_cur;
      let t2_a = t_amb * t_amb;
      let q_rad_fb = 4.2e-7 * max(0.0, t2_c * t2_c - t2_a * t2_a);
      cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + rho_cp_g * fb_relax * (t_amb - t_cur) - q_rad_fb * dt);
      let p_atm = max(1000.0, grid.mode_p.y);
      let rho_fluid = max(0.05, cons0_n.x - cons1_n.y);
      let rho_h2o_fb = max(0.0, cons0_n.x - cons1_n.y - cons1_n.z - cons1_n.w);
      let eq_f = 1.0 - exp(-min(0.4, 3.0 * dt));
      let p_cur_fb = c0.prim.x;
      if (p_cur_fb > p_atm + 50.0) {
        // Open Kylchap chimney vents ONLY fluid/gas species at exact open-system specific enthalpy h = e + P/rho!
        let frac_out = min(0.25, (1.0 - p_atm / p_cur_fb) * eq_f);
        let keep_g = 1.0 - frac_out;
        let dm_out = rho_fluid * frac_out;
        let rho_pre = max(0.05, cons0_n.x);
        let rho_next = max(0.05, cons1_n.y + rho_fluid * keep_g);
        let h_spec = (cons1_n.x + p_cur_fb) / rho_pre;
        cons0_n = vec4<f32>(rho_next, cons0_n.yzw * (rho_next / rho_pre));
        cons1_n.z = cons1_n.z * keep_g;
        cons1_n.w = cons1_n.w * keep_g;
        cons1_n.x = max(rho_next * 5.0e3, cons1_n.x - dm_out * h_spec);
      } else if (p_cur_fb < p_atm - 50.0 && rho_h2o_fb < 0.05) {
        // Open ashpan draft draws fresh 1-atm O2/N2 air at exact open-system atmospheric enthalpy cp * T_amb!
        let frac_in = min(0.25, (p_atm / max(1.0e3, p_cur_fb) - 1.0) * eq_f);
        let dm_in = rho_fluid * frac_in;
        cons0_n.x = cons0_n.x + dm_in;
        cons1_n.z = cons1_n.z + dm_in;
        cons1_n.x = cons1_n.x + dm_in * 1004.5 * t_amb;
      }
    }
  } else if (rxn_mode == 2u && t_cur > 1100.0) {
    // Baker-Just Zr + 2 H2O -> ZrO2 + 2 H2 ONLY on cells touching Zr2.5Nb cladding (fsi_coup.w > 0 or explicit aux.w > 0.01)!
    let zr_area = max(f32(fsi_coup[idx].w) * 1e-3, c0.aux.w);
    if (zr_area > 0.01) {
      // Parabolic oxide diffusion attenuation (cons1_n.y accumulates solid ZrO2 oxide layer mass density!)
      let ox_atten = 1.0 / max(0.05, 0.05 + cons1_n.y * 0.25);
      let k_bj = 3.3e4 * exp(-22900.0 / max(300.0, t_cur)) * zr_area * ox_atten;
      // Subtract non-condensable air (cons1.z) & product H2 (cons1.w) so Baker-Just NEVER oxidizes air or H2!
      let avail_h2o = max(0.0, cons0_n.x - cons1_n.z - cons1_n.w - 0.1);
      let dm_h2o = min(avail_h2o * 0.02, k_bj * avail_h2o * dt);
      let dm_h2 = dm_h2o * (4.032 / 36.03);
      let dm_o_solid = dm_h2o - dm_h2;
      let rho_pre = cons0_n.x;
      cons0_n.x = max(0.05, rho_pre - dm_o_solid);
      // Preserve fluid velocity when oxygen binds onto solid ZrO2 (zero artificial fluid acceleration!)
      cons0_n = vec4<f32>(cons0_n.x, cons0_n.yzw * (cons0_n.x / max(0.05, rho_pre)));
      cons1_n.y = cons1_n.y + dm_o_solid;
      cons1_n.w = cons1_n.w + dm_h2;
      cons1_n.x = cons1_n.x + dm_h2o * 16.26e6;
    }
  }

  // Generic Open-Port Mass/Enthalpy Exchange on GPU (aux.y == 1.0 steam-dome draw / bottom-header MCP makeup; aux.y >= 1.5 liquid feedwater):
  // Exact First-Law enthalpy flux so regulator steam withdrawal and ACFI/MCP feedwater injection directly evolve GPU water mass!
  let port1_rate_eff = select(
    fp.p4.x,
    select(
      select(fp.p4.x, fp.p5.y, fp.p5.y >= 0.0),
      select(fp.p4.x, fp.p5.x, fp.p5.x >= 0.0),
      ix < (nx / 2u)
    ),
    (bc_mask & 16u) != 0u
  );
  if (eos_mode_c == 0u && c0.aux.y > 0.5 && c0.aux.y < 1.5 && port1_rate_eff < -1e-6) {
    let rho_inert = cons1_n.z + select(0.0, cons1_n.y + cons1_n.w, rxn_mode == 1u);
    let rho_h2o_av = max(0.0, cons0_n.x - rho_inert);
    let dm_out = min(min(max(0.0, rho_h2o_av - 0.10), cons0_n.x * 0.20), (-port1_rate_eff) * dt);
    if (dm_out > 0.0) {
      let rho_pre = max(0.05, cons0_n.x);
      let h_out = (cons1_n.x + c0.prim.x) / rho_pre;
      let rho_post = max(0.05, rho_pre - dm_out);
      cons0_n = vec4<f32>(rho_post, cons0_n.yzw * (rho_post / rho_pre));
      cons1_n.x = max(rho_post * 5.0e3, cons1_n.x - dm_out * h_out);
    }
  } else if (eos_mode_c == 0u && c0.aux.y > 0.5 && c0.aux.y < 1.5 && iy == 0u && port1_rate_eff > 1e-6 && c0.prim.x < fp.p1.w) {
    // Bottom-header centrifugal pump makeup feedwater per loop when core pressure drops below pump discharge head (fp.p1.w)
    let head_frac = clamp(1.0 - c0.prim.x / max(1.0e5, fp.p1.w), 0.0, 1.0);
    let dm_in = min(max(0.0, 950.0 - cons0_n.x), port1_rate_eff * head_frac * dt);
    if (dm_in > 0.0) {
      let e_feed = 4186.0 * max(1.0, fp.p4.z - 273.15);
      cons0_n.x = cons0_n.x + dm_in;
      cons1_n.x = cons1_n.x + dm_in * e_feed;
    }
  } else if (eos_mode_c == 0u && c0.aux.y >= 1.5 && fp.p4.y > 1e-6) {
    let dm_in = min(max(0.0, 950.0 - cons0_n.x), fp.p4.y * dt);
    if (dm_in > 0.0) {
      let e_feed = 4186.0 * max(1.0, fp.p4.z - 273.15);
      cons0_n.x = cons0_n.x + dm_in;
      cons1_n.x = cons1_n.x + dm_in * e_feed;
    }
  }

  // Evaluate updated EOS ONCE for modes 0 & 1; in Mode 2 FLiBe apply Enthalpy-Porosity Darcy drag & refresh EOS!
  var eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x, &local_eshkol_rec);
  if (eos_mode_c == 2u && eos_f.z < 0.999) {
    let fl = clamp(eos_f.z, 0.0, 1.0);
    let k_darcy = max(1.0, fp.p2.y) * ((1.0 - fl) * (1.0 - fl)) / (fl * fl * fl + 1.0e-4);
    let damp = 1.0 / (1.0 + dt * k_darcy);
    let u_old = cons0_n.yzw / cons0_n.x;
    let u_damped = u_old * damp;
    cons0_n = vec4<f32>(cons0_n.x, u_damped * cons0_n.x);
    eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x, &local_eshkol_rec);
  }
  var out_cell: UnifiedFluidCell;
  out_cell.cons0 = cons0_n;
  out_cell.cons1 = cons1_n;
  out_cell.prim = vec4<f32>(eos_f.x, eos_f.y, eos_f.z, c0.prim.w);
  // Publish live shell+static cell openness in aux.x (MPM-occupied open fluid cells with fc.z < 0 obstruct FVM
  // face porosity while remaining open fluid cells for immersed-body -grad(P) & drag sampling!)
  let aux_open = select(open0, clamp(c0.prim.w, 0.0, 1.0), fsi_coup[idx].z < 0);
  out_cell.aux = vec4<f32>(aux_open, c0.aux.y, c0.aux.z, c0.aux.w);
  cells_out[idx] = out_cell;
  eshkol_wg_receipt_accum(local_eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x);
}

// Cooperative @workgroup_size(64) exact global fluid conservation, thermodynamic & max wave-speed reduction
// Workgroup storage = (4 * 16 + 8) * 64 B = 4,608 B <= 16,384 B (Apple Metal safe).
var<workgroup> sh_m0: array<vec4<f32>, 64>; // mass, energy, sum_P, max_P
var<workgroup> sh_m1: array<vec4<f32>, 64>; // sum_T, max_T, sum_phase, total_species2 (H2/CO2)
var<workgroup> sh_m2: array<vec4<f32>, 64>; // hx_sum_T, hx_sum_phase, hx_weight_sum, lower_zone_mass
var<workgroup> sh_m3: array<vec4<f32>, 64>; // hx_sum_P, rxn_sum_T, rxn_weight_sum, liq_cell_cnt
var<workgroup> sh_mw: array<vec2<f32>, 64>; // x = max(|u| + c_sound), y = exact firebox CO2 chimney vent rate (kg/s)

@compute @workgroup_size(64)
fn reduce_fluid_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  let nx = grid.dims.x;
  let ny = grid.dims.y;
  let vol = grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z;
  let p_atm = max(1000.0, grid.mode_p.y);

  var mass = 0.0;
  var energy = 0.0;
  var sum_p = 0.0;
  var max_p = 0.0;
  var sum_t = 0.0;
  var max_t = 0.0;
  var sum_ph = 0.0;
  var tot_s2 = 0.0;
  var hx_t = 0.0;
  var hx_ph = 0.0;
  var hx_w = 0.0;
  var hx_p = 0.0;
  var rxn_t = 0.0;
  var rxn_w = 0.0;
  var liq_cnt = 0.0;
  var low_mass = 0.0;
  var max_wave = 0.0;
  var rxn_co2_vent = 0.0;
  let y_split = max(1u, ny / 3u);

  for (var i = lidx; i < n_cells; i = i + 64u) {
    let c = cells_in[i];
    let cell_m = c.cons0.x * vol;
    mass = mass + cell_m;
    energy = energy + c.cons1.x * vol;
    sum_p = sum_p + c.prim.x;
    max_p = max(max_p, c.prim.x);
    sum_t = sum_t + c.prim.y;
    let is_flibe_cover_gas_only = (u32(round(grid.mode_p.x)) == 2u) && ((c.cons0.x - c.cons1.z) < 50.0);
    if (!is_flibe_cover_gas_only) {
      max_t = max(max_t, c.prim.y);
    }
    sum_ph = sum_ph + c.prim.z;
    tot_s2 = tot_s2 + c.cons1.w * vol;
    let c_fast = eval_cell_sound_speed_fast(c.cons0, c.cons1, c.prim, grid.mode_p.x);
    let u_c = length(c.cons0.yzw) / max(0.02, c.cons0.x);
    max_wave = max(max_wave, u_c + c_fast);
    let hw = select(0.0, 1.0, c.aux.y > 0.5 && c.aux.y < 1.5);
    if (hw > 0.0) {
      hx_t = hx_t + c.prim.y * hw;
      hx_ph = hx_ph + c.prim.z * hw;
      hx_p = hx_p + c.prim.x * hw;
      hx_w = hx_w + hw;
    }
    if (c.aux.w > 0.5) {
      rxn_t = rxn_t + c.prim.y;
      rxn_w = rxn_w + 1.0;
      // Exact firebox chimney CO2 export rate: 6.0/s forced Kylchap flue exchange + live overpressure relief draft!
      let k_relief = select(0.0, 3.0 * (1.0 - p_atm / max(1000.0, c.prim.x)), c.prim.x > p_atm + 50.0);
      rxn_co2_vent = rxn_co2_vent + c.cons1.w * vol * (6.0 + k_relief);
    }
    if (c.cons0.x > 100.0 && c.prim.z < 0.5) {
      liq_cnt = liq_cnt + 1.0;
    }
    let iy = (i / nx) % ny;
    if (iy < y_split) {
      low_mass = low_mass + cell_m;
    }
  }

  sh_m0[lidx] = vec4<f32>(mass, energy, sum_p, max_p);
  sh_m1[lidx] = vec4<f32>(sum_t, max_t, sum_ph, tot_s2);
  sh_m2[lidx] = vec4<f32>(hx_t, hx_ph, hx_w, low_mass);
  sh_m3[lidx] = vec4<f32>(hx_p, rxn_t, rxn_w, liq_cnt);
  sh_mw[lidx] = vec2<f32>(max_wave, rxn_co2_vent);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_m0[lidx]; let b0 = sh_m0[lidx + stride];
      let a1 = sh_m1[lidx]; let b1 = sh_m1[lidx + stride];
      let a2 = sh_m2[lidx]; let b2 = sh_m2[lidx + stride];
      sh_m0[lidx] = vec4<f32>(a0.x + b0.x, a0.y + b0.y, a0.z + b0.z, max(a0.w, b0.w));
      sh_m1[lidx] = vec4<f32>(a1.x + b1.x, max(a1.y, b1.y), a1.z + b1.z, a1.w + b1.w);
      sh_m2[lidx] = a2 + b2;
      sh_m3[lidx] = sh_m3[lidx] + sh_m3[lidx + stride];
      let aw = sh_mw[lidx]; let bw = sh_mw[lidx + stride];
      sh_mw[lidx] = vec2<f32>(max(aw.x, bw.x), aw.y + bw.y);
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let inv_n = 1.0 / max(1.0, f32(n_cells));
    let inv_hw = select(0.0, 1.0 / sh_m2[0].z, sh_m2[0].z > 1e-6);
    let inv_rw = select(0.0, 1.0 / sh_m3[0].z, sh_m3[0].z > 1e-6);
    metrics_out[0] = vec4<f32>(sh_m0[0].x, sh_m0[0].y, sh_m0[0].z * inv_n, sh_m0[0].w);
    metrics_out[1] = vec4<f32>(sh_m1[0].x * inv_n, sh_m1[0].y, sh_m1[0].z * inv_n, sh_m1[0].w);
    metrics_out[2] = vec4<f32>(sh_m2[0].x * inv_hw, sh_m2[0].y * inv_hw, sh_m2[0].w / max(1e-6, sh_m0[0].x), sh_m3[0].x * inv_hw);
    metrics_out[3] = vec4<f32>(sh_m3[0].y * inv_rw, sh_mw[0].y, sh_m3[0].w, sh_mw[0].x);
  }
}
`,Jt=`
${S}
${N}
${M}

struct VoxelFvmBodyState {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo: vec4<f32>,
  diag: vec4<f32>,
};

struct VoxelFvmParams {
  // x = sub_dt (s), y = inv_n_sub, z = body_count, w = eshkol_enabled (1/0)
  p0: vec4<f32>,
  // x = cfl_acoustic_cap (m/s), y = frame_dt_s, z = wall_time_ratio (exact (sub_dt*n_sub)/frame_dt_s <= 1), w = v_cap (m/s)
  p1: vec4<f32>,
  // xyz = finer child exclusion minM (m), w = has_parent (1.0 if nested inside coarser Schroeder parent level)
  p2: vec4<f32>,
  // xyz = finer child exclusion maxM (m), w = has_child (1.0 if this coarse level has a finer Schroeder child)
  p3: vec4<f32>,
  // x = chart_scale_m (SI m per chart unit; exact 1.0 at lab L=0, scales vertical hydrostatic head dP_si/dy_chart = -rho*g*L0!), yzw = reserved
  p4: vec4<f32>,
  // xyz = live vaporized-core radiative fireball center (m), w = spherical photosphere radius r_rad (m)
  rad0: vec4<f32>,
  // x = conserved radiative heating density q_rad (W/m^3), y = radiative condensation aerosol rate (kg/(m^3*s)), z = reserved, w = active (1.0/0.0)
  rad1: vec4<f32>,
};

const VF_SIGMA_SB: f32 = 5.670374419e-8;

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> vf: VoxelFvmParams;
@group(0) @binding(2) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(3) var<storage, read> bodies: array<VoxelFvmBodyState>;
@group(0) @binding(4) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
@group(0) @binding(6) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(8) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${Q({tableName:`eshkol_rf_table`,receiptName:`eshkol_receipt`})}

fn vf_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn vf_cell_center(ix: u32, iy: u32, iz: u32) -> vec3<f32> {
  return grid.origin_dt.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * grid.spacing_g.xyz;
}

fn vf_atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

fn eval_vf_eos(cons0: vec4<f32>, cons1: vec4<f32>, eos_mode: u32, rec: ptr<function, EshkolLocalReceipt>) -> vec4<f32> {
  let rho = max(0.05, cons0.x);
  let vel = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(vel, vel);
  let e_int = max(2.0e4, (cons1.x - ke) / rho);
  let has_hydrocarbon = (cons1.y > 1.0e-4 || cons1.w > 1.0e-4) && eos_mode != 0u;
  if (eos_mode == 0u && !has_hydrocarbon) {
    let rho_nc = max(0.0, cons1.z);
    let rho_h2 = max(0.0, cons1.w);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2);
    let eshkol_on = vf.p0.w > 0.5;
    return eshkol_eval_unified_h2o_dalton_eos(rho_h2o, rho_nc, rho_h2, 0.0, max(500.0, rho * e_int), eshkol_on, rec);
  }
  let r_gas = 287.0;
  let gamma = 1.34;
  let cv = r_gas / (gamma - 1.0);
  // Hydrocarbon combustion gas (eos_mode != 0) respects real CO2/H2O thermal dissociation ceiling (~4,000 K);
  // open-air / dry-gas shockwaves run on eos_mode == 0 (eshkol_eval_unified_h2o_dalton_eos up to 50,000 K / 250 MPa).
  let t_k = clamp(e_int / cv, 220.0, 4000.0);
  let p_pa = clamp(rho * r_gas * t_k, 1.0e4, 3.5e7);
  let burn_frac = clamp(cons1.w / max(0.05, rho), 0.0, 1.0);
  return vec4<f32>(p_pa, t_k, burn_frac, 1.0);
}

@compute @workgroup_size(4, 4, 4)
fn step_voxel_fvm_fsi(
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
    let idx = vf_idx(gid.x, gid.y, gid.z);
    let vc = vox[idx];
    let cin = cells_in[idx];
    let eos_mode = u32(round(grid.mode_p.x));
    let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
    let dvol = dx * dy * dz;
    let dt = max(1.0e-6, vf.p0.x);
    let inv_fvm_n = vf.p0.y;
    let bcnt = u32(max(0.0, round(vf.p0.z)));
    let c_cap = max(80.0, vf.p1.x);
    let wall_time_ratio = clamp(vf.p1.z, 0.0, 1.0);
    let v_cap = max(180.0, vf.p1.w);

    if (vc.occ_ids.x > 0.5) {
      var cout = cin;
      // Immersed-Boundary ghost-cell equilibration (Mittal & Iaccarino 2005):
      // Outside enclosed compression cavities (cav_id < 0.5), a moving solid body sweeping through
      // open ambient air/crankcase space must NOT freeze stale high-pressure blowby inside the solid
      // metal and re-release it as a phantom blast on the return stroke!
      if (vc.em_prop.w < 0.5 && vc.occ_ids.y >= 0.0) {
        let bi_s = u32(round(vc.occ_ids.y));
        if (bi_s < bcnt && bodies[bi_s].pos_m.w > 0.0) {
          let p_amb_s = grid.mode_p.y;
          let t_amb_s = grid.mode_p.z;
          let rho_amb_s = max(0.05, p_amb_s / (287.0 * max(200.0, t_amb_s)));
          let cv_amb_s = select(287.0 / 0.34, 717.5, eos_mode == 0u);
          cout.cons0 = vec4<f32>(rho_amb_s, 0.0, 0.0, 0.0);
          cout.cons1 = vec4<f32>(rho_amb_s * cv_amb_s * t_amb_s, 0.0, rho_amb_s, 0.0);
          cout.prim = vec4<f32>(p_amb_s, t_amb_s, 0.0, 0.0);
          cout.aux.w = 0.0;
        }
      }
      cout.prim.w = 0.0;
      cout.aux.x = select(0.0, cin.aux.x, vc.em_prop.w > 0.5 && vc.em_prop.w < 1.5);
      cells_out[idx] = cout;
    } else if (vf.p2.w > 0.5 && (gid.x <= 1u || gid.x + 2u >= nx || gid.y + 2u >= ny || gid.z <= 1u || gid.z + 2u >= nz)) {
      // Exact 2-fine-cell (= 1 coarse cell) Berger-Colella (1989) AMR ghost collar for interior Schroeder levels:
      // Matches inset=2 fine->coarse restriction with ZERO unrestricted trap cells so rising plumes & shocks
      // cross seamlessly from L0 interior (0..ny-3) -> L1 -> L2 -> L3 with exact conservation!
      cells_out[idx] = cin;
    } else {
      let rho_c = max(0.05, cin.cons0.x);
      let u_c = cin.cons0.yzw / rho_c;
      let p_c = cin.prim.x;
      let t_c = cin.prim.y;
      let z_c = cin.prim.z;
      let cell_is_h2o = (eos_mode == 0u && cin.cons1.y < 1.0e-4);
      let rho_h2o_c = max(0.0, rho_c - cin.cons1.z - cin.cons1.w);
      // True physical H2O presence (>= 10 g/m^3 covers both liquid water and low-pressure BWR steam;
      // dry ambient air has rho_h2o === 0 < 1e-3).
      let cell_is_wet_h2o = cell_is_h2o && (rho_h2o_c > 0.01);
      let dry_gas_open = (eos_mode == 0u) && (rho_h2o_c < 1.0e-3);
      let c_s_raw = select(
        sqrt(1.34 * 287.0 * clamp(t_c, 220.0, 2.0e6)),
        eval_h2o_dalton_sound_speed_fast(rho_h2o_c, cin.cons1.z, cin.cons1.w, t_c, z_c),
        cell_is_h2o
      );
      let c_s = select(min(c_s_raw, c_cap), c_s_raw, dry_gas_open);

      var dc0 = vec4<f32>(0.0);
      var dc1 = vec4<f32>(0.0);
      var d_aer = 0.0;
      let aer_c = max(0.0, cin.aux.y);
      let y_aer_c = aer_c / rho_c;
      var q_wall_sum = 0.0;
      var touches_open_amb = false;
      var max_solid_wall_t = 0.0;
      var min_solid_wall_t = 1.0e9;
      let cav_id = vc.em_prop.w;

      let dirs = array<vec3<i32>, 6>(
        vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
        vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
        vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
      );
      let inv_d = array<f32, 6>(1.0 / dx, 1.0 / dx, 1.0 / dy, 1.0 / dy, 1.0 / dz, 1.0 / dz);
      let area_f = array<f32, 6>(dy * dz, dy * dz, dx * dz, dx * dz, dx * dy, dx * dy);

      for (var f = 0u; f < 6u; f = f + 1u) {
        let df = dirs[f];
        let n_out = vec3<f32>(f32(df.x), f32(df.y), f32(df.z));
        let nx_i = i32(gid.x) + df.x;
        let ny_i = i32(gid.y) + df.y;
        let nz_i = i32(gid.z) + df.z;
        let out_of_bounds = nx_i < 0 || ny_i < 0 || nz_i < 0 || nx_i >= i32(nx) || ny_i >= i32(ny) || nz_i >= i32(nz);

        if (out_of_bounds) {
          if (ny_i < 0) {
            dc0 = dc0 - vec4<f32>(0.0, n_out * p_c) * inv_d[f];
          } else if (vf.p2.w > 0.5) {
            // Interior Schroeder level nested inside a coarser parent level:
            // Transparent non-reflecting outflow (un >= 0) so rising buoyant plumes & shockwaves glide freely
            // across level boundaries without hitting a frozen ceiling, paired with bounded characteristic inflow
            // (un < 0) refreshed every sync slice by Berger-Colella parent prolongation!
            let un_raw = dot(u_c, n_out);
            let un = select(max(un_raw * 0.5, -25.0), un_raw, un_raw >= 0.0);
            let fl0 = vec4<f32>(rho_c * un, cin.cons0.yzw * un + n_out * p_c);
            let fl1 = vec4<f32>((cin.cons1.x + p_c) * un, cin.cons1.yzw * un);
            dc0 = dc0 - fl0 * inv_d[f];
            dc1 = dc1 - fl1 * inv_d[f];
            d_aer = d_aer - (rho_c * un * y_aer_c) * inv_d[f];
          } else {
            touches_open_amb = true;
            let p_amb = grid.mode_p.y;
            let t_amb = grid.mode_p.z;
            let rho_amb = max(0.05, p_amb / (287.0 * max(200.0, t_amb)));
            let cv_amb = select(287.0 / 0.34, 717.5, eos_mode == 0u);
            let e_amb = rho_amb * cv_amb * t_amb;
            let un = dot(u_c, n_out);
            let lam = abs(un) + min(c_cap, max(c_s, 340.0));
            let fl0 = vec4<f32>(rho_c * un, cin.cons0.yzw * un + n_out * p_c);
            let fr0 = vec4<f32>(0.0, n_out * p_amb);
            let fl1 = vec4<f32>((cin.cons1.x + p_c) * un, cin.cons1.yzw * un);
            let fr1 = vec4<f32>(0.0, 0.0, 0.0, 0.0);
            let flux0 = 0.5 * (fl0 + fr0) - 0.5 * lam * (vec4<f32>(rho_amb, 0.0, 0.0, 0.0) - cin.cons0);
            let flux1 = 0.5 * (fl1 + fr1) - 0.5 * lam * (vec4<f32>(e_amb, 0.0, rho_amb, 0.0) - cin.cons1);
            dc0 = dc0 - flux0 * inv_d[f];
            dc1 = dc1 - flux1 * inv_d[f];
            if (flux0.x > 0.0) {
              d_aer = d_aer - (flux0.x * y_aer_c) * inv_d[f];
            }
          }
          continue;
        }

        let nidx = vf_idx(u32(nx_i), u32(ny_i), u32(nz_i));
        let vn = vox[nidx];

        if (vn.occ_ids.x > 0.5) {
          // Exact 1:1 ALE moving-wall swept-volume flux + sub-voxel projected cross-section + energy-passive 2-way FSI!
          // When dynamic voxel expansion enlarges cell faces beyond a small body's physical cross-section (pi*R^2),
          // area_eff caps at pi*R^2 and phi_occ scales fluid-side moving-wall work proportionally (1.0 when voxel <= body).
          var area_eff = area_f[f];
          var phi_occ = 1.0;
          if (vn.occ_ids.y >= 0.0) {
            let bi_c = u32(round(vn.occ_ids.y));
            if (bi_c < bcnt) {
              let bc = bodies[bi_c];
              if (bc.inertia_r.w > 0.0) {
                let a_body = 3.14159265 * bc.inertia_r.w * bc.inertia_r.w;
                area_eff = min(area_f[f], a_body);
                phi_occ = clamp(area_eff / max(1.0e-6, area_f[f]), 0.02, 1.0);
              }
            }
          }
          let v_wall = vn.vel_t.xyz;
          let v_into_fluid = -dot(v_wall, n_out);
          let dry_open_wall = (cav_id < 0.5) && (eos_mode == 0u) && (rho_h2o_c < 1.0e-3) && (t_c > 330.0 || aer_c > 1.0e-4);
          let m_wall = max(length(v_wall), length(u_c)) / max(1.0, min(c_s, c_cap));
          let p_wall_rat = abs(p_c - grid.mode_p.y) / max(1.0, grid.mode_p.y);
          let phi_wall = select(1.0, clamp(max(m_wall * 0.35, p_wall_rat * 2.0), 0.015, 1.0), dry_open_wall);
          let z_ac_body = rho_c * min(c_s, c_cap);
          let z_ac = z_ac_body * phi_wall;
          let p_wall = clamp(p_c + z_ac * clamp(v_into_fluid, -30.0, 30.0) * phi_occ, 1.0e4, 2.5e8);
          dc0 = dc0 - vec4<f32>(0.0, n_out * p_wall) * inv_d[f];
          if (!cell_is_h2o) {
            // Swept-volume adiabatic compression strictly inside enclosed fluid/fuel cavities (cav_id > 0.5):
            // open unconfined ambient air around moving bodies only transfers reversible gauge acoustic work (p_wall - p_amb)!
            if (cav_id > 0.5) {
              let s_max = 0.065 / max(1.0e-6, dt);
              let s_rate = clamp(clamp(v_into_fluid, -15.0, 15.0) * phi_occ * inv_d[f], -s_max, s_max);
              dc0 = dc0 + cin.cons0 * s_rate;
              dc1.x = dc1.x + (cin.cons1.x + p_wall) * s_rate;
              dc1.y = dc1.y + cin.cons1.y * s_rate;
              dc1.z = dc1.z + cin.cons1.z * s_rate;
              dc1.w = dc1.w + cin.cons1.w * s_rate;
            } else {
              dc1.x = dc1.x + (p_wall - grid.mode_p.y) * clamp(v_into_fluid, -12.0, 12.0) * phi_occ * inv_d[f];
            }
          } else {
            let p_work = select(p_wall - grid.mode_p.y, p_wall, cav_id > 0.5);
            dc1.x = dc1.x + p_work * clamp(v_into_fluid, -12.0, 12.0) * phi_occ * inv_d[f];
          }
          let t_w = vn.vel_t.w;
          max_solid_wall_t = max(max_solid_wall_t, t_w);
          min_solid_wall_t = min(min_solid_wall_t, t_w);
          // First-principles fluid-solid heat transfer:
          //   - Liquid/two-phase H2O: Rohsenow/Thom nucleate pool-boiling HTC (3.2 -> 14 -> 48 kW/m^2K)
          //   - Dry gas/plasma: baseline 210 W/m^2K + supersonic Reynolds-Colburn convective ramp above 25 m/s
          //   - Two-way Stefan-Boltzmann radiation: hot wall (>900 K) -> cool gas AND hot plasma (>1800 K) -> cooler solid,
          //     strictly 1st-Law bounded by the fluid cell's available internal energy excess!
          let v_rel_h = length(u_c - v_wall);
          let h_air_conv = 210.0 + clamp(0.018 * rho_c * 1005.0 * max(0.0, v_rel_h - 25.0), 0.0, 60000.0);
          let h_conv = select(h_air_conv, select(3200.0, select(14000.0, 48000.0, t_w > 460.0), t_w > 395.0), cell_is_wet_h2o);
          let eps_wall_to_gas = select(0.0, 0.95, !cell_is_wet_h2o && t_w > 900.0 && t_w >= t_c);
          // Optically-thin gas-voxel Beer-Lambert plasma emissivity (1 - exp(-kappa*rho*dx) <= 0.38):
          // couples hot plasma radiation into immersed targets without quenching the expanding blast core!
          let eps_plasma_to_wall = select(0.0, clamp((t_c - 1800.0) / 10000.0, 0.0, 0.38) * clamp(rho_c * 0.55, 0.15, 1.0), !cell_is_wet_h2o && t_c > max(t_w, 1800.0));
          let eps_rad_f = max(eps_wall_to_gas, eps_plasma_to_wall);
          let t_w_r = min(t_w, 5.0e5);
          let t_c_r = min(t_c, 50000.0);
          let t_w4 = t_w_r * t_w_r * t_w_r * t_w_r;
          let t_c4 = t_c_r * t_c_r * t_c_r * t_c_r;
          let q_rad_w = select(0.0, eps_rad_f * VF_SIGMA_SB * (t_w4 - t_c4) * area_eff, eps_rad_f > 0.0);
          let q_face_w_raw = h_conv * (t_w - t_c) * area_eff + q_rad_w;
          let e_ke_c = 0.5 * dot(cin.cons0.yzw, cin.cons0.yzw) / rho_c;
          let e_int_c = max(0.0, cin.cons1.x - e_ke_c);
          let cv_loc = select(287.0 / 0.34, 717.5, eos_mode == 0u);
          // Substep-independent 1st-Law cooling rate bound (<= 36 s^-1 per face: transfers real fireball heat
          // to engulfed close-in targets while preserving > 55% of core blast pressure across 16-160 substeps!)
          let max_cool_w = max(0.0, (e_int_c - rho_c * cv_loc * t_w) * dvol * min(0.08 / max(1.0e-6, dt), 36.0));
          let q_face_w = select(max(q_face_w_raw, -max_cool_w), q_face_w_raw, q_face_w_raw >= 0.0);
          q_wall_sum = q_wall_sum + q_face_w / dvol;
          // Physical thermal ablation & boiling metal/oxide vapor aerosol injection strictly on finest level
          // (ZERO empty-air smoke fabrication on coarse Schroeder levels L1..L7!)
          if (!cell_is_wet_h2o && cav_id < 0.5 && vf.p3.w < 0.5 && (t_w > 1400.0 || t_c > 2200.0)) {
            let t_abl = max(t_w, t_c);
            let q_abl_w = max(abs(q_face_w), 6.0e5 * area_eff * clamp((t_abl - 1400.0) / 2200.0, 0.0, 10.0));
            d_aer = d_aer + clamp(q_abl_w / (2.0e6 * dvol), 0.0, 45.0);
          }

          var n_in = n_out;
          if (vn.surf_n.w > 0.5 && length(vn.surf_n.xyz) > 0.5) {
            var cand_in = -normalize(vn.surf_n.xyz);
            let proj_c = dot(cand_in, n_out);
            if (proj_c < 0.0) { cand_in = -cand_in; }
            if (abs(proj_c) > 0.25) { n_in = cand_in; }
          }

          let v_rel = u_c - v_wall;
          let v_n_in = max(0.0, dot(v_rel, n_in));
          let v_t_vec = v_rel - n_in * dot(v_rel, n_in);
          let f_deflect = n_in * (1.35 * rho_c * v_n_in * v_n_in * area_eff);
          let f_skin = v_t_vec * (0.25 * rho_c * length(v_t_vec) * area_eff);
          let is_open_blast = (cav_id < 0.5) && (eos_mode == 0u) && (rho_h2o_c < 1.0e-3) && (p_c > 3.0e5 || t_c > 1200.0 || length(u_c) > 100.0);
          let f_aero_cap = select(2.5e3, max(2.5e5, 8.0e5 * area_eff), is_open_blast);
          let f_tot_cap = select(3.2e3, max(5.0e5, 2.0e6 * area_eff), is_open_blast);
          let q_face_cap = select(5.0e6, 2.0e9, is_open_blast);
          let f_aero = clamp(f_deflect + f_skin, vec3<f32>(-f_aero_cap), vec3<f32>(f_aero_cap));
          dc0 = dc0 - vec4<f32>(0.0, f_aero / dvol);

          let p_sol_c = vf_cell_center(u32(nx_i), u32(ny_i), u32(nz_i));
          let in_finer_child = (vf.p3.w > 0.5) && all(p_sol_c >= vf.p2.xyz) && all(p_sol_c <= vf.p3.xyz);
          if (!in_finer_child && vn.occ_ids.y >= 0.0) {
            let bi = u32(round(vn.occ_ids.y));
            if (bi < bcnt) {
              let b = bodies[bi];
              vf_atomic_add_f32(&wrenches[bi * 8u + 6u], clamp(-q_face_w * inv_fvm_n * wall_time_ratio, -q_face_cap, q_face_cap));
              if (b.pos_m.w > 0.0) {
                // Exact backward-Euler implicit-drag stabilization on the acoustic impedance damping term
                // guarantees energy-passive FSI across ALL voxel resolutions, body masses, and frame dt values!
                let frame_dt = max(1.0e-4, vf.p1.y);
                let dp_static = p_c - grid.mode_p.y;
                let alpha_ac = (z_ac_body * area_eff * frame_dt) / max(0.05, b.pos_m.w);
                let dp_ac_body = (z_ac_body * clamp(v_into_fluid, -30.0, 30.0)) / (1.0 + alpha_ac);
                let dp_gauge = clamp(dp_static + dp_ac_body, -2.5e8, 2.5e8);
                let f_press = n_in * (dp_gauge * area_eff);
                let f_tot = clamp(f_press + f_aero, vec3<f32>(-f_tot_cap), vec3<f32>(f_tot_cap)) * inv_fvm_n;
                let r_rel = p_sol_c - b.pos_m.xyz;
                let tau_tot = cross(r_rel, f_tot);
                let woff = bi * 8u;
                vf_atomic_add_f32(&wrenches[woff + 0u], f_tot.x);
                vf_atomic_add_f32(&wrenches[woff + 1u], f_tot.y);
                vf_atomic_add_f32(&wrenches[woff + 2u], f_tot.z);
                vf_atomic_add_f32(&wrenches[woff + 3u], tau_tot.x);
                vf_atomic_add_f32(&wrenches[woff + 4u], tau_tot.y);
                vf_atomic_add_f32(&wrenches[woff + 5u], tau_tot.z);
              }
            }
          }
        } else {
          if (vn.em_prop.w < 0.5) {
            touches_open_amb = true;
          }
          let cnb = cells_in[nidx];
          let rho_n = max(0.05, cnb.cons0.x);
          let u_n = cnb.cons0.yzw / rho_n;
          let p_n = cnb.prim.x;
          let t_n = cnb.prim.y;
          let un_l = dot(u_c, n_out);
          let un_r = dot(u_n, n_out);
          let nb_is_h2o = (eos_mode == 0u && cnb.cons1.y < 1.0e-4);
          let rho_h2o_n = max(0.0, rho_n - cnb.cons1.z - cnb.cons1.w);
          let aer_n_face = max(0.0, cnb.aux.y);
          let dry_gas_face = (eos_mode == 0u) && (rho_h2o_c < 1.0e-3) && (rho_h2o_n < 1.0e-3)
            && (t_c > 330.0 || t_n > 330.0 || aer_c > 1.0e-4 || aer_n_face > 1.0e-4);
          let c_sn_raw = select(
            sqrt(1.34 * 287.0 * clamp(t_n, 220.0, 2.0e6)),
            eval_h2o_dalton_sound_speed_fast(rho_h2o_n, cnb.cons1.z, cnb.cons1.w, t_n, cnb.prim.z),
            nb_is_h2o
          );
          let c_sn = select(min(c_sn_raw, c_cap), c_sn_raw, dry_gas_face);
          let fl0 = vec4<f32>(rho_c * un_l, cin.cons0.yzw * un_l + n_out * p_c);
          let fr0 = vec4<f32>(rho_n * un_r, cnb.cons0.yzw * un_r + n_out * p_n);
          let fl1 = vec4<f32>((cin.cons1.x + p_c) * un_l, cin.cons1.yzw * un_l);
          let fr1 = vec4<f32>((cnb.cons1.x + p_n) * un_r, cnb.cons1.yzw * un_r);
          let s_l = min(un_l - c_s, un_r - c_sn);
          let s_r = max(un_l + c_s, un_r + c_sn);
          var flux0 = vec4<f32>(0.0);
          var flux1 = vec4<f32>(0.0);
          if (s_l >= 0.0) {
            flux0 = fl0;
            flux1 = fl1;
          } else if (s_r <= 0.0) {
            flux0 = fr0;
            flux1 = fr1;
          } else {
            let dl_m = rho_c * (s_l - un_l);
            let dr_m = rho_n * (s_r - un_r);
            let denom_s = min(-1.0e-6, dl_m - dr_m);
            let s_star = clamp((p_n - p_c + un_l * dl_m - un_r * dr_m) / denom_s, s_l, s_r);
            if (dry_gas_face) {
              // Exact conservative Fleischmann et al. (2020) / Rieper (2011) Low-Mach HLLC-LM 3-wave Riemann solver
              // for dry open-air shockwaves (phi_lm -> 1.0) and low-Mach buoyant plumes (phi_lm -> 0.015):
              // strictly telescoping F(L->R) == -F(R->L) to machine precision!
              let m_loc = max(length(u_c) / max(1.0, c_s), length(u_n) / max(1.0, c_sn));
              let p_jump_ratio = abs(p_n - p_c) / max(1.0, min(p_c, p_n));
              let phi_lm = clamp(max(m_loc * 0.35, p_jump_ratio * 2.0), 0.015, 1.0);
              let p_avg = 0.5 * (p_c + p_n);
              let p_star_std = p_avg + 0.5 * (dl_m * (s_star - un_l) + dr_m * (s_star - un_r));
              let p_star = max(1.0, mix(p_avg, p_star_std, phi_lm));
              let dp_lm = p_star - p_star_std;
              if (s_star >= 0.0) {
                let fac_l = clamp((s_l - un_l) / min(-1.0e-6, s_l - s_star), 0.15, 6.0);
                let rho_sl = rho_c * fac_l;
                let u_sl = u_c + n_out * (s_star - un_l);
                let e_sl = fac_l * (cin.cons1.x + rho_c * (s_star - un_l) * (s_star + p_c / min(-1.0e-6, dl_m)));
                let us0 = vec4<f32>(rho_sl, u_sl * rho_sl);
                let us1 = vec4<f32>(e_sl, cin.cons1.yzw * fac_l);
                flux0 = fl0 + s_l * (us0 - cin.cons0) + vec4<f32>(0.0, n_out * dp_lm);
                flux1 = fl1 + s_l * (us1 - cin.cons1) + vec4<f32>(s_star * dp_lm, 0.0, 0.0, 0.0);
              } else {
                let fac_r = clamp((s_r - un_r) / max(1.0e-6, s_r - s_star), 0.15, 6.0);
                let rho_sr = rho_n * fac_r;
                let u_sr = u_n + n_out * (s_star - un_r);
                let e_sr = fac_r * (cnb.cons1.x + rho_n * (s_star - un_r) * (s_star + p_n / max(1.0e-6, dr_m)));
                let us0 = vec4<f32>(rho_sr, u_sr * rho_sr);
                let us1 = vec4<f32>(e_sr, cnb.cons1.yzw * fac_r);
                flux0 = fr0 + s_r * (us0 - cnb.cons0) + vec4<f32>(0.0, n_out * dp_lm);
                flux1 = fr1 + s_r * (us1 - cnb.cons1) + vec4<f32>(s_star * dp_lm, 0.0, 0.0, 0.0);
              }
            } else {
              // Exact Toro (1994) HLLC 3-wave Riemann solver for two-phase liquid/steam H2O & IC combustion gases:
              // exact contact-discontinuity preservation with ZERO acoustic smearing across 880:1.2 liquid-air surfaces!
              if (s_star >= 0.0) {
                let fac_l = clamp((s_l - un_l) / min(-1.0e-6, s_l - s_star), 0.05, 20.0);
                let rho_sl = rho_c * fac_l;
                let u_sl = u_c + n_out * (s_star - un_l);
                let e_sl = fac_l * (cin.cons1.x + rho_c * (s_star - un_l) * (s_star + p_c / min(-1.0e-6, dl_m)));
                let us0 = vec4<f32>(rho_sl, u_sl * rho_sl);
                let us1 = vec4<f32>(e_sl, cin.cons1.yzw * fac_l);
                flux0 = fl0 + s_l * (us0 - cin.cons0);
                flux1 = fl1 + s_l * (us1 - cin.cons1);
              } else {
                let fac_r = clamp((s_r - un_r) / max(1.0e-6, s_r - s_star), 0.05, 20.0);
                let rho_sr = rho_n * fac_r;
                let u_sr = u_n + n_out * (s_star - un_r);
                let e_sr = fac_r * (cnb.cons1.x + rho_n * (s_star - un_r) * (s_star + p_n / max(1.0e-6, dr_m)));
                let us0 = vec4<f32>(rho_sr, u_sr * rho_sr);
                let us1 = vec4<f32>(e_sr, cnb.cons1.yzw * fac_r);
                flux0 = fr0 + s_r * (us0 - cnb.cons0);
                flux1 = fr1 + s_r * (us1 - cnb.cons1);
              }
            }
          }
          // Strictly symmetric per-face 3D explicit CFL limiter (max(|s_l|, |s_r|) is bit-identical across L<->R):
          // guarantees F(L->R) == -F(R->L) exact mass/momentum/energy conservation and prevents unsplit CFL blowup
          // & Cartesian diamond artifacts at high dt/Mach while staying strictly 1.000000 on all subsonic flows!
          let s_face_max = max(abs(s_l), abs(s_r));
          let cfl_face_lim = min(1.0, 0.28 / max(1.0e-6, s_face_max * dt * inv_d[f]));
          flux0 = flux0 * cfl_face_lim;
          flux1 = flux1 * cfl_face_lim;
          let t_face = 0.5 * (t_c + t_n);
          // Physical gas thermal conductivity: real dry air is ~0.03-0.15 W/(m*K) (NOT 1.2 W/(m*K), which diffused
          // hot rising fireballs away in 100 ms!); keep 1.2 W/(m*K) for wet steam/IC cylinder-wall mixing.
          var k_th_f = select(1.2, 0.15, dry_gas_face);
          if (!cell_is_wet_h2o && t_face > 4200.0) {
            // Optically-thick Rosseland radiative diffusion in hot ionized plasma (> 4200 K):
            // bounded to realistic atmospheric fireball photospheric conductivity (<= 8.0 W/(m*K))
            // so the rising buoyant fireball retains its 1,500-3,000 K core buoyancy for seconds!
            let k_rad_phys = min(8.0, 5.333333 * VF_SIGMA_SB * t_face * t_face * t_face * 0.0005);
            let d_f = 1.0 / max(1.0e-4, inv_d[f]);
            let k_cfl = 0.08 * min(rho_c, rho_n) * 717.5 * d_f * d_f / max(1.0e-6, dt);
            k_th_f = k_th_f + min(k_rad_phys, k_cfl);
          }
          let q_cond = -k_th_f * (t_n - t_c) * inv_d[f];
          dc0 = dc0 - flux0 * inv_d[f];
          dc1 = dc1 - (flux1 + vec4<f32>(q_cond, 0.0, 0.0, 0.0)) * inv_d[f];
          // Strictly conservative upwind HLLC mass-flux advection + tight subgrid eddy mixing of smoke/vapor aerosol (aux.y)
          let aer_n = max(0.0, cnb.aux.y);
          let y_aer_n = aer_n / rho_n;
          let f_aer_adv = select(flux0.x * y_aer_n, flux0.x * y_aer_c, flux0.x >= 0.0);
          let d_turb = min(0.12 / (inv_d[f] * inv_d[f] * max(1.0e-6, dt)), 0.008 * (1.0 / max(1.0e-4, inv_d[f])) * (length(u_c) + length(u_n) + 0.25));
          let f_aer_diff = -d_turb * (aer_n - aer_c) * inv_d[f];
          d_aer = d_aer - (f_aer_adv + f_aer_diff) * inv_d[f];
        }
      }

      // Exact hydrostatic-perturbation buoyancy (rho_c - rho_amb) * g_y * chart_scale_m:
      //   - Quiescent uniform-pressure air (rho_c == rho_amb) -> 0.000 N (eliminates t=0 room-air collapse & resting-object wiggle!)
      //   - Liquid H2O (998 vs 1.2 kg/m^3) -> exact Pascal hydrostatic pressure gradient dP_si/dy_chart = -rho * g_si * L0!
      //   - Superheated fireball/smoke (rho_c << rho_amb) -> true physical Archimedes upward lift driving a rising toroidal mushroom cloud!
      //   - Vacuum (p_amb <= 100 Pa) -> rho_amb = 0 (exact free-fall)
      let rho_amb_b = select(0.0, clamp(grid.mode_p.y / (287.0 * max(200.0, grid.mode_p.z)), 0.0, 20.0), grid.mode_p.y > 100.0);
      let drho_buoy = rho_c - rho_amb_b;
      let g_hydro = grid.spacing_g.w * max(1.0e-6, vf.p4.x);
      dc0.z = dc0.z + drho_buoy * g_hydro;

      // Physical photosphere-limited radiative cooling of superheated open-air fireball (> 1,200 K) +
      // post-shock vaporized-metal/oxide condensation aerosol strictly inside the rising buoyant fireball (P < 3.5 bar)
      // so the initial supersonic blast wave travels through clear air while the rising fireball cools gradually over
      // ~1.5-2.5 s into a glowing orange toroidal head and billowing mushroom cloud!
      var q_rad_cool = 0.0;
      if (!cell_is_wet_h2o && cav_id < 0.5 && t_c > 1200.0) {
        let t_amb_r = max(200.0, grid.mode_p.z);
        let t4_r = t_c * t_c * t_c * t_c;
        let ta4_r = t_amb_r * t_amb_r * t_amb_r * t_amb_r;
        let kappa_p = clamp(0.00018 + 0.0012 * aer_c, 0.00018, 0.0020) * (rho_c / max(0.05, rho_amb_b + 0.05));
        let q_rad_raw = 4.0 * kappa_p * VF_SIGMA_SB * (t4_r - ta4_r);
        let e_ke_r = 0.5 * dot(cin.cons0.yzw, cin.cons0.yzw) / rho_c;
        let e_int_r = max(0.0, cin.cons1.x - e_ke_r);
        let cv_r = select(287.0 / 0.34, 717.5, eos_mode == 0u);
        // Two-stage Stefan-Boltzmann photosphere cooling: above 7,500 K ionized plasma radiates rapidly (4.8/s)
        // down to the luminous orange-gold photosphere; from 7,500 K -> 1,400 K optically-thick cooling holds at 0.65/s.
        let e_1400 = rho_c * cv_r * 1400.0;
        let e_7500 = rho_c * cv_r * 7500.0;
        let q_rad_max = max(0.0, (min(e_int_r, e_7500) - e_1400) * 0.65)
                      + max(0.0, e_int_r - e_7500) * 4.8;
        q_rad_cool = min(q_rad_raw, q_rad_max);
      }
      dc1.x = dc1.x + (drho_buoy / rho_c) * cin.cons0.z * g_hydro + q_wall_sum - q_rad_cool;

      // Physical scorched-ground stem & Mach-stem blast dust entrainment along y = 0 (strictly outside any finer
      // Schroeder child box so ground dust is never double-counted, and strictly 0 in calm ambient air!):
      //   - On L0 (vf.p3.w < 0.5): hot crater (> 390 K) or converging warm afterwind underneath the rising fireball
      //   - On outer Schroeder levels L1..L_k (vf.p3.w > 0.5, outside child): genuine supersonic Mach-stem ground
      //     scour (> 18 m/s) or scorching fireball ground contact (> 420 K), driving a realistic expanding dust skirt!
      let p_cell_c = vf_cell_center(gid.x, gid.y, gid.z);
      let in_child_cell = (vf.p3.w > 0.5) && all(p_cell_c >= vf.p2.xyz) && all(p_cell_c <= vf.p3.xyz);

      // Conserved prompt radiative-fireball transport on outer Schroeder levels (L2..L_k, dx >= 0.5 m, strictly outside
      // near-field L0/L1 where exact 3D neutronics + HLLC already drive the 1.75 m blast arena, and inset by 1 coarse
      // cell so the Berger-Colella prolongation buffer ring stays seamlessly continuous — ZERO level-cut seams!).
      let in_child_rad = (vf.p3.w > 0.5)
        && all(p_cell_c >= vf.p2.xyz + vec3<f32>(dx, 0.0, dz))
        && all(p_cell_c <= vf.p3.xyz - vec3<f32>(dx, dy, dz));
      if (vf.rad1.w > 0.5 && vf.p3.w > 0.5 && dx >= 0.5 && !in_child_rad && !cell_is_wet_h2o && cav_id < 0.5 && grid.mode_p.y > 1000.0) {
        let d_rad_v = p_cell_c - vf.rad0.xyz;
        let r_rad_s = max(1.0, vf.rad0.w);
        let r2_norm = dot(d_rad_v, d_rad_v) / (r_rad_s * r_rad_s);
        if (r2_norm < 4.0) {
          let w_rad = exp(-r2_norm);
          let e_ke_rf = 0.5 * dot(cin.cons0.yzw, cin.cons0.yzw) / rho_c;
          let e_int_rf = max(0.0, cin.cons1.x - e_ke_rf);
          let cv_rf = select(287.0 / 0.34, 717.5, eos_mode == 0u);
          let e_cap_rf = rho_c * cv_rf * 32000.0;
          let q_rad_in = min(vf.rad1.x * w_rad, max(0.0, e_cap_rf - e_int_rf) / max(1.0e-4, dt));
          dc1.x = dc1.x + q_rad_in;
          if (aer_c < rho_c * 0.55 && vf.rad1.y > 0.0) {
            d_aer = d_aer + vf.rad1.y * w_rad;
          }
        }
      }
      if (gid.y == 0u && !cell_is_wet_h2o && cav_id < 0.5 && !in_child_cell && grid.mode_p.y > 1000.0) {
        let u_xz = length(vec2<f32>(u_c.x, u_c.z));
        let is_coarse_outer = vf.p3.w > 0.5;
        let hot_crater = t_c > select(390.0, 420.0, is_coarse_outer);
        let warm_afterwind = select(
          (t_c > 335.0) && (u_c.y > 1.0) && (u_xz > 1.0),
          (u_xz > 18.0) && (p_c > grid.mode_p.y * 1.06 || t_c > 350.0),
          is_coarse_outer
        );
        if ((hot_crater || warm_afterwind) && aer_c < rho_c * 0.55) {
          let therm_drive = max(0.0, (t_c - select(390.0, 420.0, is_coarse_outer)) / 1100.0);
          let wind_drive = select(
            0.0,
            select(
              clamp((u_xz - 0.8) * 0.07 * clamp(u_c.y * 0.3, 0.25, 1.8), 0.0, 1.4),
              clamp((u_xz - 18.0) * 0.018, 0.0, 2.2),
              is_coarse_outer
            ),
            warm_afterwind
          );
          let scour_boost = 1.0 + clamp(u_xz * 0.04, 0.0, 2.2);
          let dy_ent = select(max(0.05, dy), max(0.5, dy), is_coarse_outer);
          d_aer = d_aer + clamp((therm_drive * 0.95 * scour_boost + wind_drive * 0.75) / dy_ent, 0.0, select(4.5, 0.45, is_coarse_outer));
        }
      }

      var next0 = cin.cons0 + dc0 * dt;
      var next1 = cin.cons1 + dc1 * dt;
      let rho_was_low = next0.x < 0.05;
      next0.x = clamp(next0.x, 0.05, 1200.0);
      let v_new = next0.yzw / next0.x;
      let v_mag = length(v_new);
      if (v_mag > v_cap) { next0 = vec4<f32>(next0.x, v_new * (v_cap / v_mag) * next0.x); }
      next1.y = clamp(next1.y, 0.0, next0.x * 0.25);
      next1.z = clamp(next1.z, 0.0, next0.x - next1.y);
      next1.w = clamp(next1.w, 0.0, max(0.0, next0.x - next1.y - next1.z));
      // When dry air (zero H2O) hits the 0.05 kg/m^3 vacuum density floor, keep the added floor mass as dry air
      // rather than hallucinating phantom H2O steam (rho - cons1.z > 0) inside an open-air fireball!
      if (eos_mode == 0u && rho_was_low && rho_h2o_c <= 1.0e-4 && next1.y < 1.0e-4) {
        next1.z = max(0.0, next0.x - next1.w);
      }

      // First-principles open-manifold boundary replenishment (driven strictly by cavity fill geometry & local
      // thermodynamics — ZERO role tags!):
      //   1. Open fuel-air intake mouths (cav_fill == 2 touching ambient air below 1.65*P_amb) draw fresh cool
      //      stoichiometric air-fuel charge during intake/scavenge strokes instead of burning dry on stroke #2.
      //   2. Heated boiling H2O boiler cavities (cav_fill == 1 touching hot walls > 385 K) receive closed-loop
      //      cool condensate feedwater return when liquid/steam inventory depletes, preventing dryout stall
      //      while staying 100% inert when unheated (T <= 385 K).
      // Cool carburetor / scavenge-blower intake plenum replenishment strictly inside cool manifold walls (T_wall < 385 K),
      // supplying fresh 340 K stoichiometric charge at mild scavenge pressure (~1.38 atm) so BDC cross-flow scavenging
      // purges exhaust and refills the cylinder every cycle without quenching hot combustion chambers (T_wall >= 420 K)!
      let in_cool_intake_plenum = (min_solid_wall_t > 200.0 && min_solid_wall_t < 385.0 && max_solid_wall_t < 420.0);
      if (cav_id > 1.5 && cav_id < 2.5 && in_cool_intake_plenum && p_c < grid.mode_p.y * 1.65) {
        let t_in = 340.0;
        let p_scav = grid.mode_p.y * 1.15;
        let rho_in = max(0.85, p_scav / (287.0 * t_in));
        let e_in = rho_in * (287.0 / 0.34) * t_in;
        let rel_f = clamp(dt * 600.0, 0.0, 0.55);
        next0.x = mix(next0.x, rho_in, rel_f);
        next1.x = mix(next1.x, e_in + 0.5 * dot(next0.yzw, next0.yzw) / max(0.05, next0.x), rel_f);
        next1.y = mix(next1.y, 0.064 * rho_in, rel_f);
        next1.z = mix(next1.z, 0.936 * rho_in, rel_f);
        next1.w = mix(next1.w, 0.0, rel_f);
      } else if (cav_id > 0.5 && cav_id < 1.5 && eos_mode == 0u && !touches_open_amb && (max_solid_wall_t > 385.0 || t_c > 380.0) && cin.aux.x > 1.0) {
        // Closed-loop condenser feedwater return strictly toward this cavity's physical seeded fill density (cin.aux.x)
        let rho_target = cin.aux.x;
        let rho_h2o_now = max(0.0, next0.x - next1.z - next1.w);
        if (rho_h2o_now < rho_target * 0.85) {
          let drho_feed = (rho_target - rho_h2o_now) * clamp(dt * 1.8, 0.0, 0.12);
          let t_feed = max(395.0, min(465.0, t_c));
          let e_feed_spec = 4186.0 * (t_feed - 273.15);
          next0.x = clamp(next0.x + drho_feed, 0.05, 1200.0);
          next1.x = next1.x + drho_feed * e_feed_spec;
        }
      } else if (cav_id > 0.5 && cav_id < 1.5 && eos_mode == 0u && cin.aux.x > 950.0 && t_c < 350.0 && grid.spacing_g.w < -0.5) {
        // Constant-head gravity-fed liquid H2O reservoir inflow (maintains seeded hydrostatic head cin.aux.x under gravity;
        // strictly dormant at 0g or in heated boilers where cin.aux.x <= 880!)
        let rho_target = cin.aux.x;
        let rho_h2o_now = max(0.0, next0.x - next1.z - next1.w);
        if (rho_h2o_now < rho_target * 0.995) {
          let drho_feed = (rho_target - rho_h2o_now) * clamp(dt * 14.0, 0.0, 0.35);
          let e_feed_spec = 4186.0 * max(10.0, t_c - 273.15);
          next0.x = clamp(next0.x + drho_feed, 0.05, 1200.0);
          next1.x = next1.x + drho_feed * e_feed_spec;
        }
      }

      let prim_new = eval_vf_eos(next0, next1, eos_mode, &eshkol_rec);
      var cout = cin;
      cout.cons0 = next0;
      cout.cons1 = next1;
      cout.prim = vec4<f32>(prim_new.x, prim_new.y, prim_new.z, 1.0);
      // Maintain canonical UnifiedFluidCell.aux.x openness (1.0 in open air/gas, seeded rhoW in H2O boiler cavities)
      // so MPM fluid_pressure_fsi_accel couples real blast winds & pressure gradients onto molten droplets!
      cout.aux.x = select(1.0, max(1.0, cin.aux.x), cav_id > 0.5 && cav_id < 1.5);
      // Conserved smoke / vaporized-oxide / ground-dust aerosol density (kg/m^3) with gentle cool gravitational settling
      let aer_decay = select(1.0, exp(-0.08 * dt), prim_new.y < 520.0);
      cout.aux.y = clamp((aer_c + d_aer * dt) * aer_decay, 0.0, max(0.25, next0.x * 0.85));
      // Track physical intra-frame shockwave peak pressure (tau = 22 ms) so supersonic blast waves
      // traversing the open domain within a 16.7 ms frame aren't decayed away before frame-end telemetry!
      cout.aux.z = max(max(p_c, prim_new.x), cin.aux.z * exp(-dt * 45.0));
      // Preserve live aux.w from Gate 2 chemistry pass across FVM advection steps
      cells_out[idx] = cout;
    }
    eshkol_wg_receipt_accum(eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x + gid.y * nx + gid.z * nx * ny);
}
`,Yt=`
${S}
${x}
${N}
${M}

struct VoxelFvmEmParams {
  p0: vec4<f32>,
  p1: vec4<f32>,
  p2: vec4<f32>,
  p3: vec4<f32>,
  p4: vec4<f32>,
  rad0: vec4<f32>,
  rad1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> vf: VoxelFvmEmParams;
@group(0) @binding(2) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(3) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;

fn fvm_cell_fus_wm3(ec: UnifiedEmCell) -> f32 {
  if (ec.te_ti.z <= 1.0e16 || ec.te_ti.w <= 0.5) { return 0.0; }
  let fcode = u32(round(clamp(ec.te_ti.w, 0.0, 16777215.0)));
  let xd = f32(fcode & 127u) * 0.01;
  let xt = f32((fcode >> 7u) & 127u) * 0.01;
  let xh3 = f32((fcode >> 14u) & 127u) * 0.01;
  let xpb = f32((fcode >> 21u) & 7u) / 140.0;
  var p_wm3 = 0.0;
  if (ec.b_psi.w > 0.0 && ec.b_psi.w < 1.0e36) {
    let j_per_n = select(
      select(1.170e-12, 0.908e-12, xd < 1.0e-4 && xt > 1.0e-4),
      2.818e-12,
      xd > 1.0e-4 && xt > 1.0e-4
    );
    p_wm3 = p_wm3 + ec.b_psi.w * j_per_n;
  } else if (ec.b_psi.w < 0.0 && ec.b_psi.w > -1.0e36) {
    p_wm3 = p_wm3 + (-ec.b_psi.w);
  } else {
    let ti_ev = ec.te_ti.y;
    if ((xh3 > 1.0e-4 || xpb > 1.0e-4) && ti_ev > 1000.0 && ec.te_ti.z < 1.0e31) {
      let ti_kev = ti_ev * 1.0e-3;
      let n25_e = max(1.0e-8, ec.te_ti.z * 1.0e-25);
      let n25_d = n25_e * xd;
      let n25_h = n25_e * xh3;
      if (n25_d > 1.0e-10 && n25_h > 1.0e-10) {
        let sv22_h3 = clamp(bosch_hale_dhe3_m3s(ti_kev) * 1.0e22, 0.0, 1.0e5);
        p_wm3 = p_wm3 + (n25_d * n25_h) * sv22_h3 * 2.93999e16;
      }
      if (n25_h > 1.0e-10) {
        let sv22_h3h3 = clamp(bosch_hale_he3he3_m3s(ti_kev) * 1.0e22, 0.0, 1.0e5);
        p_wm3 = p_wm3 + (0.5 * n25_h * n25_h) * sv22_h3h3 * 2.06040e16;
      }
      if (xpb > 1.0e-5 && ti_kev >= 2.0) {
        let sv22_pb = clamp(nevins_swain_pb11_m3s(ti_kev) * 1.0e22, 0.0, 1.0e5);
        p_wm3 = p_wm3 + (n25_e * n25_e * xpb) * sv22_pb * 1.39069e16;
      }
    }
  }
  return clamp(p_wm3, 0.0, 1.0e24);
}

@compute @workgroup_size(4, 4, 4)
fn couple_voxel_fvm_em_mhd(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let idx = (gid.z * ny + gid.y) * nx + gid.x;
  let vc = vox[idx];
  if (vc.occ_ids.x > 0.5) { return; }
  var fc = fluid_cells[idx];
  if (fc.prim.w < 0.5) { return; }

  let ec = em_cells[idx];
  let b_vec = ec.b_psi.xyz;
  let j_vec = ec.j_eta.xyz;
  let j_mag = length(j_vec);
  let has_plasma = ec.te_ti.z > 1.0e16;
  let t_c = fc.prim.y;

  // Direct fusion energy coupling from local cell and 6 face-neighbor solid/vapor fusing cores
  var p_fus_fvm = fvm_cell_fus_wm3(ec) * 0.50;
  let nb_dirs = array<vec3<i32>, 6>(
    vec3<i32>(1, 0, 0), vec3<i32>(-1, 0, 0),
    vec3<i32>(0, 1, 0), vec3<i32>(0, -1, 0),
    vec3<i32>(0, 0, 1), vec3<i32>(0, 0, -1)
  );
  for (var d = 0u; d < 6u; d = d + 1u) {
    let sx = i32(gid.x) + nb_dirs[d].x;
    let sy = i32(gid.y) + nb_dirs[d].y;
    let sz = i32(gid.z) + nb_dirs[d].z;
    if (sx >= 0 && sy >= 0 && sz >= 0 && sx < i32(nx) && sy < i32(ny) && sz < i32(nz)) {
      let nidx = (u32(sz) * ny + u32(sy)) * nx + u32(sx);
      let nec = em_cells[nidx];
      if (nec.te_ti.z > 1.0e16 && nec.te_ti.w > 0.5 && (vox[nidx].occ_ids.x > 0.5 || nec.b_psi.w > 0.0 || nec.te_ti.y > 1000.0)) {
        p_fus_fvm = p_fus_fvm + fvm_cell_fus_wm3(nec) * 0.15;
      }
    }
  }
  if (!has_plasma && p_fus_fvm <= 1.0 && (t_c < 3500.0 || j_mag <= 1.0)) { return; }

  let dt = max(1.0e-5, vf.p1.y);
  let v_cap = max(180.0, vf.p1.w);
  let rho = max(0.05, fc.cons0.x);
  let u_old = fc.cons0.yzw / rho;
  let ke_old = 0.5 * rho * dot(u_old, u_old);

  // 1. Exact Lorentz J x B MHD momentum impulse & kinetic work
  var u_new = u_old;
  if (j_mag > 1.0 && length(b_vec) > 1.0e-5) {
    let f_lorentz = cross(j_vec, b_vec);
    let dv = clamp((f_lorentz / rho) * dt, vec3<f32>(-0.35 * v_cap), vec3<f32>(0.35 * v_cap));
    u_new = u_old + dv;
    let u_len = length(u_new);
    if (u_len > v_cap) {
      u_new = u_new * (v_cap / u_len);
    }
  }
  let ke_new = 0.5 * rho * dot(u_new, u_new);
  fc.cons0 = vec4<f32>(rho, u_new * rho);

  // 2. Exact Spitzer Ohmic Joule heating + direct fusion deposition + ionized plasma thermal equilibration
  let eta_eff = clamp(ec.j_eta.w, 1.0e-10, 1.0);
  var dq_vol = select(0.0, min(5.0e10, eta_eff * dot(j_vec, j_vec)) * dt, j_mag > 1.0);
  if (p_fus_fvm > 1.0) {
    dq_vol = dq_vol + clamp(p_fus_fvm * dt, 0.0, 1.0e17);
  }
  let eos_mode = u32(round(grid.mode_p.x));
  let rho_h2o = max(0.0, rho - fc.cons1.z - fc.cons1.w);
  let cv_loc = select(287.0 / 0.34, 717.5, eos_mode == 0u);
  if (has_plasma && ec.te_ti.y > 1.0) {
    let is_dry_air = (eos_mode == 0u && rho_h2o <= 1.0e-4);
    let is_h2o_mode = (eos_mode == 0u && rho_h2o > 1.0e-4);
    let t_eq_cap = select(select(4000.0, 5000.0, is_h2o_mode), 2.0e7, is_dry_air);
    let cv_eq = select(cv_loc, 4186.0, is_h2o_mode);
    let t_plasma_k = clamp(ec.te_ti.y * 11604.518, 300.0, t_eq_cap);
    if (t_plasma_k > t_c) {
      let e_int_cur = max(0.0, fc.cons1.x - ke_old);
      let e_int_target = rho * cv_eq * t_plasma_k;
      dq_vol = dq_vol + max(0.0, e_int_target - e_int_cur) * clamp(dt * 12.0, 0.0, 0.35);
    }
  }
  fc.cons1.x = max(ke_new + rho * 2.0e4, fc.cons1.x + (ke_new - ke_old) + dq_vol);

  if (eos_mode == 0u && fc.cons1.y < 1.0e-4) {
    let e_int_new = max(500.0, fc.cons1.x - ke_new);
    let prim_em = eval_unified_h2o_dalton_eos(rho_h2o, max(0.0, fc.cons1.z), max(0.0, fc.cons1.w), 0.0, e_int_new);
    fc.prim = vec4<f32>(prim_em.x, prim_em.y, prim_em.z, 1.0);
    fc.aux.z = max(fc.aux.z, prim_em.x);
  } else {
    let hi_em = (has_plasma && ec.te_ti.y > 10.0) || p_fus_fvm > 1.0;
    let e_int_spec = max(2.0e4, (fc.cons1.x - ke_new) / rho);
    let t_max_em = select(4000.0, 50000.0, hi_em);
    let t_new = clamp(e_int_spec / cv_loc, 220.0, t_max_em);
    let p_new = clamp(rho * 287.0 * t_new, 1.0e4, select(3.5e7, 2.5e8, hi_em));
    fc.prim = vec4<f32>(p_new, t_new, fc.prim.z, 1.0);
    fc.aux.z = max(fc.aux.z, p_new);
  }
  fluid_cells[idx] = fc;
}
`,Xt=new WeakMap;function Zt(e,t){let n=Xt.get(e);if(!n){let t=e.createShaderModule({label:`ulg-vox-fvm-wgsl`,code:Jt}),r=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});n={bgl:r,stepPipe:e.createComputePipeline({label:`ulg-vox-fvm-step`,layout:e.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:t,entryPoint:`step_voxel_fvm_fsi`}}),emCoupleBgl:null,emCouplePipe:null},Xt.set(e,n)}if(t&&!n.emCouplePipe){let t=e.createShaderModule({label:`ulg-vox-fvm-em-wgsl`,code:Yt});n.emCoupleBgl=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),n.emCouplePipe=e.createComputePipeline({label:`ulg-vox-fvm-em-couple`,layout:e.createPipelineLayout({bindGroupLayouts:[n.emCoupleBgl]}),compute:{module:t,entryPoint:`couple_voxel_fvm_em_mhd`}})}return n}function Qt(e,{id:t=Gt,after:n=[],bodiesBuf:r,eshkolReceiptBuf:i=null,cflAcousticCap:o=450,enableEshkolClosures:s=!0,emCouplingActive:c=!1,active:l=!0}={}){let{device:u,grid:d}=e,f=!i,p=r||e.solidNodesBuf,m=i||null,h=!1,g=null,_=null,v=null,y=null,b=null,x=-1,S=new Map,C=null,w=()=>{if(h)return;h=!0,m||(m=u.createBuffer({label:`${e.label}-vox-fvm-eshkol-receipt`,size:ie,usage:k.STORAGE|k.COPY_SRC|k.COPY_DST}),u.queue.writeBuffer(m,0,new Uint32Array(re)));let t=Zt(u,!!e.hasEm);g=t.bgl,_=t.stepPipe,v=t.emCoupleBgl,y=t.emCouplePipe,b=u.createBuffer({label:`${e.label}-vox-fvm-params`,size:16*256,usage:k.UNIFORM|k.COPY_DST})};function T(t){let n=e.schroederFieldTree,r=n?n.epoch:0;x!==r&&(S.clear(),C=null,x=r);let i=S.get(t);if(!i){let r=n?n.getLevelHeaderBinding(t):{buffer:e.gridHeaderBuf},a=n?n.getLevelSolidVoxelBinding(t):{buffer:e.solidVoxelBuf},o=n?n.getLevelFluidBinding(t,0):{buffer:e.fluidBufA},s=n?n.getLevelFluidBinding(t,1):{buffer:e.fluidBufB},c=(n,i)=>u.createBindGroup({layout:g,entries:[{binding:0,resource:r},{binding:1,resource:{buffer:b,offset:t*256,size:112}},{binding:2,resource:a},{binding:3,resource:{buffer:p}},{binding:4,resource:n},{binding:5,resource:i},{binding:6,resource:{buffer:e.wrenchBuf}},{binding:7,resource:{buffer:e.eshkolTableBuf}},{binding:8,resource:{buffer:m}}]});i={bgAB:c(o,s),bgBA:c(s,o)},S.set(t,i)}return i}function E(t){if(!v)return null;let n=e.schroederFieldTree,r=n?n.epoch:0;if(x!==r&&(S.clear(),C=null,x=r),!C){let t=n?n.levels[0]?.slotIdx??0:0,r=n?n.getLevelHeaderBinding(0):{buffer:e.gridHeaderBuf},i=n?n.getLevelSolidVoxelBinding(0):{buffer:e.solidVoxelBuf},a=n?n.getLevelEmBinding(0):{buffer:e.emBufA},o=n?n.getLevelFluidBinding(0,0):{buffer:e.fluidBufA},s=n?n.getLevelFluidBinding(0,1):{buffer:e.fluidBufB},c=e=>u.createBindGroup({layout:v,entries:[{binding:0,resource:r},{binding:1,resource:{buffer:b,offset:t*256,size:112}},{binding:2,resource:i},{binding:3,resource:a},{binding:4,resource:e}]});C=[c(o),c(s)]}return C[t===0?0:1]}let D={cflAcousticCap:Math.max(120,Number(o)||450),liveMaxWaveSpeedMs:0,liveMaxWindSpeedMs:0,radFireball:null,enableEshkolClosures:!!s,emCouplingActive:!!c,active:!!l,_resolvedSubsteps:16,_syncSlices:1,_levelPlan:[]};D.active&&w();let O=new Float32Array(28),A=!1;return Object.freeze({id:t,after:Object.freeze([...n]),spatialAuthority:a.CANONICAL_SS_EPOCH,isActive:e=>!!(D.active&&e.hasFluid&&e.hasSolidVoxels),prepareStep(e,t,n={}){if(A||!D.active)return;w();let r=Math.max(1e-5,Number(t)||1/60),i=e.schroederFieldTree,a=Math.max(0,Number(n.liveMaxWaveSpeedMs??D.liveMaxWaveSpeedMs)||0),o=Math.max(0,Number(n.liveMaxWindSpeedMs??D.liveMaxWindSpeedMs)||0);if(i&&i.activeLevelCount>=1){let t=i.activeLevelCount,n=a>0,s=i.levels[0],c=Math.min(s.dx,s.dy,s.dz),l=Math.max(s.liveMaxWaveSpeedMs||0,a),d=Math.max(s.liveMaxWindSpeedMs||0,o),f=n||l>600?Math.min(4500,Math.max(D.cflAcousticCap,l*1.15)):D.cflAcousticCap,p=n||d>120?Math.min(1800,Math.max(180,d*1.35+150)):180,m=Math.min(n?512:384,Math.max(r<.004?2:8,Math.ceil(r/(.24*c/(f+p))))),h=t>=2?Math.min(8,Math.max(4,Math.ceil(m/8))):1,g=[];for(let s=0;s<t;s+=1){let c=i.levels[s],l=Math.min(c.dx,c.dy,c.dz),d=Math.max(c.liveMaxWaveSpeedMs||0,s<=1?a:a*.75),f=Math.max(c.liveMaxWindSpeedMs||0,s<=1?o:o*.65),p=n||d>600?Math.min(4500,Math.max(D.cflAcousticCap,d*1.15)):D.cflAcousticCap,m=n||f>120?Math.min(1800,Math.max(180,f*1.35+150)):180,_=.24*l/(p+m),v=r<.004?2:s===0?8:4,y=Math.max(16,Math.floor((n?512:384)/Math.max(1,1<<Math.min(3,Math.max(0,s))))),x=Math.min(y,Math.max(v,Math.ceil(r/_))),S=Math.max(2,Math.ceil(x/h/2)*2),C=S*h,w=r/C,T=+(s+1<t),E=+(s>0),k=Number.isFinite(Number(e.chartScaleM))&&Number(e.chartScaleM)>0?Number(e.chartScaleM):1,A=D.radFireball,j=A&&A.active>.5?1:0;O.set([w,1/C,e.solidBodyCount||0,+!!D.enableEshkolClosures,p,r,Math.min(1,w*C/r),m,c.childMinM[0],c.childMinM[1],c.childMinM[2],T,c.childMaxM[0],c.childMaxM[1],c.childMaxM[2],E,k,0,0,0,j>.5&&A.cx||0,j>.5&&A.cy||0,j>.5&&A.cz||0,j>.5?Math.max(1,A.rRadM||1):1,j>.5?Math.max(0,A.qRadWm3||0):0,j>.5?Math.max(0,A.aerRate||0):0,0,j]),u.queue.writeBuffer(b,c.slotIdx*256,O),g.push({slotIdx:c.slotIdx,subPerSlice:S})}D._syncSlices=h,D._levelPlan=g,i.writeCouplingStepParams();return}let s=Math.min(d.dx,d.dy,d.dz),c=a>0?Math.min(4500,Math.max(D.cflAcousticCap,a*1.15)):D.cflAcousticCap,l=o>0?Math.min(1800,Math.max(180,o*1.35+150)):180,f=.24*s/(c+l),p=Math.min(a>0?512:384,Math.max(r<.004?2:8,Math.ceil(r/f))),m=Math.max(2,Math.ceil(p/2)*2),h=r/m;D._resolvedSubsteps=m,D._syncSlices=1,D._levelPlan=[];let g=Number.isFinite(Number(e.chartScaleM))&&Number(e.chartScaleM)>0?Number(e.chartScaleM):1,_=D.radFireball,v=_&&_.active>.5?1:0;O.set([h,1/m,e.solidBodyCount||0,+!!D.enableEshkolClosures,c,r,Math.min(1,h*m/r),l,1e9,1e9,1e9,0,-1e9,-1e9,-1e9,0,g,0,0,0,v>.5&&_.cx||0,v>.5&&_.cy||0,v>.5&&_.cz||0,v>.5?Math.max(1,_.rRadM||1):1,v>.5?Math.max(0,_.qRadWm3||0):0,v>.5?Math.max(0,_.aerRate||0):0,0,v]),u.queue.writeBuffer(b,0,O)},encodeStep(e,t){if(A||!D.active||!t.hasFluid||!t.hasSolidVoxels)return null;w();let n=Math.ceil(d.nx/4),r=Math.ceil(d.ny/4),i=Math.ceil(d.nz/4),a=t.schroederFieldTree,o=e.beginComputePass({label:`${t.label}-vox-fvm`});if(t.hasEm&&D.emCouplingActive&&y){let e=E(a?0:t.fluidPing);e&&(o.setPipeline(y),o.setBindGroup(0,e),o.dispatchWorkgroups(n,r,i))}if(a&&D._levelPlan.length>0){let e=D._syncSlices||1,t=a.activeLevelCount>=2;t&&a.encodeRestrictAllInPass(o,{includeFluid:!0,fullDomain:!1});for(let s=0;s<e;s+=1){for(let e=D._levelPlan.length-1;e>=0;--e){t&&e+1<D._levelPlan.length&&a.encodeProlongatePairInPass(o,e,{includeFluid:!0}),o.setPipeline(_);let{slotIdx:s,subPerSlice:c}=D._levelPlan[e],{bgAB:l,bgBA:u}=T(s);for(let e=0;e<c;e+=1)o.setBindGroup(0,e&1?u:l),o.dispatchWorkgroups(n,r,i)}t&&a.encodeRestrictAllInPass(o,{includeFluid:!0,fullDomain:!1})}return t&&a.encodeProlongateAllInPass(o,{includeFluid:!0}),o.end(),null}let s=D._resolvedSubsteps||16,{bgAB:c,bgBA:l}=T(0);o.setPipeline(_);for(let e=0;e<s;e+=1)o.setBindGroup(0,t.fluidPing===0?c:l),o.dispatchWorkgroups(n,r,i),t.swapFluidBuffers();return o.end(),null},getTelemetry:()=>({hasReadback:!1,mode:`solid-voxel-fvm`}),getEshkolReceiptBuffer:()=>m,setActive(e){D.active=!!e},setParams(e={}){Object.assign(D,e)},dispose(){if(!A&&(A=!0,h)){try{b.destroy()}catch{}if(f&&m)try{m.destroy()}catch{}}}})}var $t=`
${S}

struct UnifiedTracer {
  pos_t: vec4<f32>,
  vel_k: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read_write> tracers: array<UnifiedTracer>;

fn tcidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

@compute @workgroup_size(64)
fn advect_fluid_tracers(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n = arrayLength(&tracers);
  if (i >= n) { return; }
  var tr = tracers[i];
  if (tr.vel_k.z < 1.5 || tr.vel_k.z >= 2.0) { return; }

  let dt = clamp(grid.origin_dt.w, 1e-4, 0.12);
  let rel = (tr.pos_t.xyz - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz) - 0.5;
  let nx = i32(grid.dims.x); let ny = i32(grid.dims.y); let nz = i32(grid.dims.z);
  let x0 = clamp(i32(floor(rel.x)), 0, nx - 1);
  let y0 = clamp(i32(floor(rel.y)), 0, ny - 1);
  let z0 = clamp(i32(floor(rel.z)), 0, nz - 1);
  let x1 = min(nx - 1, x0 + 1);
  let y1 = min(ny - 1, y0 + 1);
  let z1 = min(nz - 1, z0 + 1);
  let fx = clamp(rel.x - f32(x0), 0.0, 1.0);
  let fy = clamp(rel.y - f32(y0), 0.0, 1.0);
  let fz = clamp(rel.z - f32(z0), 0.0, 1.0);

  let c000 = cells_in[tcidx(u32(x0), u32(y0), u32(z0))];
  let c100 = cells_in[tcidx(u32(x1), u32(y0), u32(z0))];
  let c010 = cells_in[tcidx(u32(x0), u32(y1), u32(z0))];
  let c110 = cells_in[tcidx(u32(x1), u32(y1), u32(z0))];
  let c001 = cells_in[tcidx(u32(x0), u32(y0), u32(z1))];
  let c101 = cells_in[tcidx(u32(x1), u32(y0), u32(z1))];
  let c011 = cells_in[tcidx(u32(x0), u32(y1), u32(z1))];
  let c111 = cells_in[tcidx(u32(x1), u32(y1), u32(z1))];

  let u000 = c000.cons0.yzw / max(0.2, c000.cons0.x);
  let u100 = c100.cons0.yzw / max(0.2, c100.cons0.x);
  let u010 = c010.cons0.yzw / max(0.2, c010.cons0.x);
  let u110 = c110.cons0.yzw / max(0.2, c110.cons0.x);
  let u001 = c001.cons0.yzw / max(0.2, c001.cons0.x);
  let u101 = c101.cons0.yzw / max(0.2, c101.cons0.x);
  let u011 = c011.cons0.yzw / max(0.2, c011.cons0.x);
  let u111 = c111.cons0.yzw / max(0.2, c111.cons0.x);
  let u_loc = mix(mix(mix(u000, u100, fx), mix(u010, u110, fx), fy), mix(mix(u001, u101, fx), mix(u011, u111, fx), fy), fz);

  let spd = length(u_loc);
  let c_mid = cells_in[tcidx(u32(nx / 2), u32(ny / 2), u32(nz / 2))];
  let u_core_spd = length(c_mid.cons0.yzw / max(0.2, c_mid.cons0.x));
  // Check live freeze-plug drain-throat phase (cell (nx/2, 3, nz/2)): solid plug seals core bottom!
  let c_plug = cells_in[tcidx(u32(nx / 2), min(3u, u32(ny - 1)), u32(nz / 2))];
  let plug_open = c_plug.prim.z >= 0.5;
  var p = tr.pos_t.xyz + u_loc * dt;
  // Purely fluid-velocity driven closed primary loop recirculation inside the molten core vessel:
  // never leak pumped core tracers through the solid vessel floor when the freeze plug is frozen!
  let r_xz = length(p.xz);
  let hit_wall = c000.prim.w < 0.5;
  let escaped_core = (p.y > 2.02 || r_xz > 1.38 || hit_wall || (!plug_open && p.y < -0.52));
  let at_bottom_return = (p.y < -0.45 && r_xz > 0.28 && u_loc.y <= 0.04);
  if ((u_core_spd > 0.02 || spd > 0.02) && (escaped_core || at_bottom_return)) {
    let h = f32((i * 2654435761u + u32(abs(p.x * 997.0 + p.y * 521.0 + p.z * 313.0))) & 1023u) * (1.0 / 1024.0);
    let ang = atan2(p.z, p.x) + 0.51 + h * 1.4;
    let r_in = 0.16 + sqrt(clamp(h, 0.02, 0.98)) * 0.72;
    p = vec3<f32>(r_in * cos(ang), -0.42 + f32(i % 9u) * 0.06, r_in * sin(ang));
  } else if (!plug_open && p.y < -0.58) {
    p.y = -0.55;
  } else if (p.y < -2.40) {
    p.y = -2.38;
  }
  let t_loc = mix(mix(mix(c000.prim.y, c100.prim.y, fx), mix(c010.prim.y, c110.prim.y, fx), fy), mix(mix(c001.prim.y, c101.prim.y, fx), mix(c011.prim.y, c111.prim.y, fx), fy), fz);
  tr.pos_t = vec4<f32>(p, t_loc);
  tracers[i] = tr;
}
`;function en(e,{id:t=Gt,after:n=[],useSolidVoxels:r=!1,bodiesBuf:i=null,eshkolReceiptBuf:o=null,active:s=!0,viscosityPaS:c=.002,thermalCondWMK:l=.6,reactionMode:u=0,wallBcMask:d=7,cflAcousticCap:f=360,darcyDragS:p=800,substeps:m=4,outletPressurePa:h=101325,outletOpenFrac:g=1,enableEshkolClosures:_=!0,emCouplingActive:v=!1}={}){if(r&&e?.hasSolidVoxels)return Qt(e,{id:t,after:n,bodiesBuf:i,eshkolReceiptBuf:o,cflAcousticCap:f,enableEshkolClosures:_,emCouplingActive:v,active:s});let{device:y}=e,b=y.createShaderModule({label:`${e.label}-fvm-wgsl`,code:qt}),x=y.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),S=y.createPipelineLayout({bindGroupLayouts:[x]}),C=y.createComputePipeline({label:`${e.label}-fvm-step`,layout:S,compute:{module:b,entryPoint:`step_compressible_fvm`}}),w=y.createComputePipeline({label:`${e.label}-fvm-reduce`,layout:S,compute:{module:b,entryPoint:`reduce_fluid_metrics`}}),T=e.tracerCount>0&&e.eosMode===2,E=null,D=null,O=null,A=0;if(T){let t=y.createShaderModule({label:`${e.label}-fvm-tracers-wgsl`,code:$t}),n=y.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});E=y.createComputePipeline({label:`${e.label}-fvm-advect-tracers`,layout:y.createPipelineLayout({bindGroupLayouts:[n]}),compute:{module:t,entryPoint:`advect_fluid_tracers`}}),D=y.createBindGroup({layout:n,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:e.fluidBufA}},{binding:2,resource:{buffer:e.tracerBuf}}]}),O=y.createBindGroup({layout:n,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:e.fluidBufB}},{binding:2,resource:{buffer:e.tracerBuf}}]}),A=Math.max(1,Math.ceil(e.tracerCount/64))}let j=y.createBuffer({label:`${e.label}-fvm-params`,size:96,usage:k.UNIFORM|k.COPY_DST}),M=y.createBuffer({label:`${e.label}-fvm-metrics`,size:64,usage:k.STORAGE|k.COPY_SRC}),N=y.createBuffer({label:`${e.label}-fvm-eshkol-receipt`,size:ie,usage:k.STORAGE|k.COPY_SRC|k.COPY_DST}),ee=new Uint32Array(re);y.queue.writeBuffer(N,0,ee);let te=y.createBuffer({label:`${e.label}-fvm-metrics-read`,size:64+ie,usage:k.MAP_READ|k.COPY_DST}),ne=y.createBindGroup({layout:x,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:e.fluidBufA}},{binding:3,resource:{buffer:e.fluidBufB}},{binding:4,resource:{buffer:e.fsiCellCouplingBuf}},{binding:5,resource:{buffer:M}},{binding:6,resource:{buffer:e.eshkolTableBuf}},{binding:7,resource:{buffer:N}}]}),P=y.createBindGroup({layout:x,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:e.fluidBufB}},{binding:3,resource:{buffer:e.fluidBufA}},{binding:4,resource:{buffer:e.fsiCellCouplingBuf}},{binding:5,resource:{buffer:M}},{binding:6,resource:{buffer:e.eshkolTableBuf}},{binding:7,resource:{buffer:N}}]}),F=Math.max(1,Math.ceil(e.grid.cellCount/64)),ae=new Float32Array(24),oe={hasReadback:!1,totalMassKg:0,totalEnergyJ:0,meanPressurePa:e.ambientPressurePa,maxPressurePa:e.ambientPressurePa,meanTempK:e.ambientTempK,maxTempK:e.ambientTempK,meanPhaseFrac:0,totalSpecies2Kg:0,hxZoneMeanTempK:0,hxZoneMeanPhaseFrac:0,lowerThirdMassFrac:0,hxZoneMeanPressurePa:0,fireboxMeanTempK:0,fireboxCo2VentRateKgS:0,liquidCellCount:0,maxWaveSpeedMs:0,eshkolClosureReceipt:Fe(ee,{enabled:_})},I=!1,L={viscosityPaS:c,thermalCondWMK:l,reactionMode:u,wallBcMask:d,cflAcousticCap:f,darcyDragS:p,substeps:Math.max(1,Math.trunc(m)),outletPressurePa:h,hxLeftHWM3K:-1,hxRightHWM3K:-1,hxCoreHWM3K:0,pumpAccelYMs2:0,rxnSupplyKgM3S:0,hxSinkTempK:300,hxHWM3K:0,qVolScale:1,port1MassRateKgM3S:0,port1LeftMassRateKgM3S:-1,port1RightMassRateKgM3S:-1,port2MassRateKgM3S:0,feedTempK:320,outletOpenFrac:g,enableEshkolClosures:!!_};function se(e,t,n={}){let r=Math.max(1,Math.trunc(n.substeps??L.substeps)),i=Math.min(e.grid.dx,e.grid.dy,e.grid.dz),a=Math.max(20,Number(n.cflAcousticCap??L.cflAcousticCap)),o=Math.round(Number(n.reactionMode??L.reactionMode)||0),s=o===2&&(!oe.hasReadback||oe.maxTempK>950||oe.totalSpecies2Kg>1e-4),c=e.eosMode===2?880:e.eosMode===1?2405:s?4500:1205,l=o===2?s?4500:2400:e.eosMode===1?1400:o===1?1150:520,u=oe.hasReadback?Math.max(oe.maxWaveSpeedMs*1.35+120,a+l):a+c,d=.28*i/u,f=Math.max(r,Math.ceil(t/d));L._resolvedSubsteps=f;let p=t/f;ae.set([p,n.viscosityPaS??L.viscosityPaS,n.thermalCondWMK??L.thermalCondWMK,n.reactionMode??L.reactionMode,n.wallBcMask??L.wallBcMask,n.hxLeftHWM3K??L.hxLeftHWM3K,n.hxRightHWM3K??L.hxRightHWM3K,n.outletPressurePa??L.outletPressurePa,a,n.darcyDragS??L.darcyDragS,n.pumpAccelYMs2??L.pumpAccelYMs2,n.rxnSupplyKgM3S??L.rxnSupplyKgM3S,n.hxCoreHWM3K??L.hxCoreHWM3K,n.hxSinkTempK??L.hxSinkTempK,n.hxHWM3K??L.hxHWM3K,n.qVolScale??L.qVolScale,n.port1MassRateKgM3S??L.port1MassRateKgM3S,n.port2MassRateKgM3S??L.port2MassRateKgM3S,n.feedTempK??L.feedTempK,n.outletOpenFrac??L.outletOpenFrac,n.port1LeftMassRateKgM3S??L.port1LeftMassRateKgM3S,n.port1RightMassRateKgM3S??L.port1RightMassRateKgM3S,n.enableEshkolClosures??L.enableEshkolClosures?1:0,0]),y.queue.writeBuffer(j,0,ae)}function R(e,t,n,r={}){let i=L._resolvedSubsteps||L.substeps,a=!!(r.enableEshkolClosures??L.enableEshkolClosures),o=e.beginComputePass({label:`${t.label}-fvm-fused`});o.setPipeline(C);for(let e=0;e<i;e+=1)o.setBindGroup(0,t.fluidPing===0?ne:P),o.dispatchWorkgroups(F),t.swapFluidBuffers();T&&E&&(o.setPipeline(E),o.setBindGroup(0,t.fluidPing===0?D:O),o.dispatchWorkgroups(A));let s=!!r.readTelemetry&&!I&&te.mapState===`unmapped`;return s&&(o.setPipeline(w),o.setBindGroup(0,t.fluidPing===0?ne:P),o.dispatchWorkgroups(1)),o.end(),s?(e.copyBufferToBuffer(M,0,te,0,64),e.copyBufferToBuffer(N,0,te,64,ie),I=!0,async()=>{try{await te.mapAsync(GPUMapMode.READ);let e=te.getMappedRange().slice(0);te.unmap();let t=new Float32Array(e,0,16),n=new Uint32Array(e,64,re);oe={hasReadback:!0,totalMassKg:t[0],totalEnergyJ:t[1],meanPressurePa:t[2],maxPressurePa:t[3],meanTempK:t[4],maxTempK:t[5],meanPhaseFrac:t[6],totalSpecies2Kg:t[7],hxZoneMeanTempK:t[8],hxZoneMeanPhaseFrac:t[9],lowerThirdMassFrac:t[10],hxZoneMeanPressurePa:t[11],fireboxMeanTempK:t[12],fireboxCo2VentRateKgS:t[13],liquidCellCount:Math.round(t[14]),maxWaveSpeedMs:t[15],eshkolClosureReceipt:Fe(n,{enabled:a})}}finally{I=!1}return oe}):null}return Object.freeze({id:t,canonicalSolver:Kt,after:Object.freeze([...n]),spatialAuthority:a.CANONICAL_SS_EPOCH,isActive:e=>!!e.hasFluid,prepareStep:se,encodeStep:R,createCanonicalHllcFvmOperator:(e={})=>Pt(y,e),createCanonicalHelmholtzEosOperator:(e={})=>Wt(y,e),evaluateHelmholtzPhaseEosF64:Ut,getTelemetry:()=>({...oe}),getEshkolClosureBank:()=>e.eshkolClosureBank,resetEshkolReceipt(){y.queue.writeBuffer(N,0,ee),oe.eshkolClosureReceipt=Fe(ee,{enabled:!!L.enableEshkolClosures})},setParams(e={}){Object.assign(L,e)},dispose(){for(let e of[j,M,N,te])try{e.destroy()}catch{}}})}var tn=-6.42,nn=-6.12,rn=.15,an=Object.freeze([`vis`,`jwst`,`ir`,`uv`,`xray`,`radio`,`cmb`]),on=Object.freeze({vis:Object.freeze({key:`vis`,min:tn,max:nn,active:!1,shortLabel:`VIS`,buttonLabel:`👁 Visible`,label:`👁 Human Visible (380–750 nm)`}),jwst:Object.freeze({key:`jwst`,min:-6,max:-4.7,active:!0,shortLabel:`JWST IR`,buttonLabel:`🔭 JWST IR`,label:`🔭 JWST NIRCam / MIRI IR (1–20 μm)`}),ir:Object.freeze({key:`ir`,min:-5.45,max:-4.6,active:!0,shortLabel:`Thermal IR`,buttonLabel:`🔥 Thermal IR`,label:`🔥 Thermal IR (3.5–25 μm)`}),uv:Object.freeze({key:`uv`,min:-7.9,max:-6.5,active:!0,shortLabel:`UV`,buttonLabel:`⚡ UV / Aurora`,label:`⚡ UV / Aurora (12–320 nm)`}),xray:Object.freeze({key:`xray`,min:-12,max:-8.2,active:!0,shortLabel:`X-Ray / γ`,buttonLabel:`☢️ X-Ray / γ`,label:`☢️ X-Ray / Gamma (1 pm–6 nm)`}),radio:Object.freeze({key:`radio`,min:-1.1,max:.8,active:!0,shortLabel:`21cm Radio`,buttonLabel:`📡 21cm Radio`,label:`📡 21 cm Radio / Synchrotron (8 cm–6 m)`}),cmb:Object.freeze({key:`cmb`,min:-3.2,max:-2,active:!0,shortLabel:`CMB μW`,buttonLabel:`🌌 CMB μW`,label:`🌌 CMB / mm Microwave (0.6–10 mm)`})});function sn(){return{log10LambdaMin:tn,log10LambdaMax:nn,active:!1,gain:1,preset:`vis`}}function cn(e){let t=Number(e);if(!Number.isFinite(t))return`550 nm`;let n=10**t;return n<1e-11?`${(n*0xe8d4a51000).toFixed(1)} pm`:n<1e-9?`${(n*0xe8d4a51000).toFixed(0)} pm`:n<1e-6?`${(n*1e9).toFixed(0)} nm`:n<.001?`${(n*1e6).toFixed(1)} μm`:n<.1?`${(n*1e3).toFixed(1)} mm`:n<1?`${(n*100).toFixed(1)} cm`:`${n.toFixed(1)} m`}function ln(e){if(!e||!e.active)return on.vis.label;let t=e.preset&&Object.prototype.hasOwnProperty.call(on,e.preset)?on[e.preset]:null;return t?t.label:`${cn(e.log10LambdaMin)} – ${cn(e.log10LambdaMax)} (10^${e.log10LambdaMin.toFixed(1)}..10^${e.log10LambdaMax.toFixed(1)} m)`}function un(e){if(!e||!e.active)return`VIS`;let t=e.preset&&Object.prototype.hasOwnProperty.call(on,e.preset)?on[e.preset]:null;return t?t.shortLabel:cn(.5*(e.log10LambdaMin+e.log10LambdaMax))}function dn(e,t,{active:n=null,preset:r=`custom`,gain:i=1}={}){let a=Number(e),o=Number(t),s=Number.isFinite(a)?Math.max(-13,Math.min(1-rn,a)):tn,c=Number.isFinite(o)?Math.max(s+rn,Math.min(1,o)):nn;(!Number.isFinite(s)||!Number.isFinite(c))&&(s=tn,c=nn);let l=Math.abs(s- -6.42)<.08&&Math.abs(c- -6.12)<.08,u=n===null?!l:!!n,d=u?String(r||`custom`):`vis`;if(u&&d===`custom`)for(let e of an){let t=on[e];if(t.active&&Math.abs(s-t.min)<.04&&Math.abs(c-t.max)<.04){d=e;break}}let f=Number(i);return{log10LambdaMin:s,log10LambdaMax:c,active:u,gain:Number.isFinite(f)?Math.max(.2,Math.min(4,f)):1,preset:d}}function fn(e,{gain:t=1}={}){let n=String(e||``).trim().toLowerCase();if(!Object.prototype.hasOwnProperty.call(on,n))return null;let r=on[n];return dn(r.min,r.max,{active:r.active,preset:n,gain:t})}function pn(e){if(e==null)return null;let t=String(e).trim().toLowerCase();if(!t)return null;let n=fn(t);if(n)return n;let r=t.split(/[,:]/).map(e=>Number(e.trim()));return r.length>=2&&Number.isFinite(r[0])&&Number.isFinite(r[1])?dn(Math.min(r[0],r[1]),Math.max(r[0],r[1]),{active:null,preset:`custom`,gain:r.length>=3&&Number.isFinite(r[2])?r[2]:1}):null}function mn(e){return!e||!e.active?null:e.preset&&e.preset!==`custom`&&Object.prototype.hasOwnProperty.call(on,e.preset)?e.preset:`${e.log10LambdaMin.toFixed(2)},${e.log10LambdaMax.toFixed(2)}`}function hn(e){let t=e&&typeof e==`object`?e:sn(),n=+!!t.active;return[Number.isFinite(t.log10LambdaMin)?t.log10LambdaMin:tn,Number.isFinite(t.log10LambdaMax)?t.log10LambdaMax:nn,n,Number.isFinite(t.gain)?Math.max(.2,Math.min(4,t.gain)):1]}function gn(e=`cam.em_sensor`){let t=String(e||`cam.em_sensor`).trim();return`
fn em_band_weight(log_lam: f32, center: f32, half_w: f32) -> f32 {
  let d = (log_lam - center) / max(0.08, half_w);
  return exp(-(d * d));
}

fn em_planck_response(log_lam: f32, temp_k: f32) -> f32 {
  let t_safe = max(2.7, temp_k);
  // x = h c / (lambda k_B T); log10(h c / k_B) = -1.842006
  let log10_x = clamp(-1.842006 - log_lam - log(t_safe) * 0.43429448, -8.0, 1.86);
  let x = pow(10.0, log10_x);
  // Exact dimensionless Planck spectral brightness B_nu(x) / B_nu(x_peak) = (x^3 / (exp(x) - 1)) / 1.421435:
  //   - Peaks cleanly at 1.0 when x = 2.82144 (exact Wien frequency peak!)
  //   - Falls smoothly as x^2 -> 0 in Rayleigh-Jeans radio (so 2.725 K empty space is pitch-black in 21cm Radio!)
  //   - Falls exponentially as x^3 exp(-x) -> 0 on the Wien short-wavelength side (honest thermal contrast!)
  var rel = 0.0;
  if (x < 0.01) {
    rel = (x * x) / (1.421435 * (1.0 + 0.5 * x));
  } else {
    rel = ((x * x * x) / max(1e-6, exp(x) - 1.0)) / 1.421435;
  }
  return clamp(pow(max(0.0, rel), 0.55) * 1.15, 0.0, 2.4);
}

fn em_channel_at(
  log_lam: f32,
  vis_lum: f32,
  temp_k: f32,
  uv_aur: f32,
  xray_synch: f32,
  radio_hi: f32,
  gamma_511: f32
) -> f32 {
  let w_vis = em_band_weight(log_lam, -6.26, 0.28);
  let w_uv  = em_band_weight(log_lam, -7.25, 0.72);
  let w_xr  = em_band_weight(log_lam, -9.45, 1.25);
  let w_gam = clamp((1.0 - smoothstep(-13.1, -10.8, log_lam)) * 0.65 + em_band_weight(log_lam, -13.35, 0.52) * 0.85, 0.0, 1.65);
  let w_rad = smoothstep(-2.4, -0.6, log_lam);
  let thermal = em_planck_response(log_lam, temp_k);
  return vis_lum * w_vis * 1.15
    + thermal
    + uv_aur * w_uv * 1.65
    + xray_synch * w_xr * 1.85
    + radio_hi * w_rad * 1.75
    + gamma_511 * w_gam * 2.10;
}

fn em_sensor_map_rgb(
  vis_rgb: vec3<f32>,
  temp_k: f32,
  uv_aur: f32,
  xray_synch: f32,
  radio_hi: f32,
  gamma_511: f32
) -> vec3<f32> {
  if (${t}.z < 0.5) {
    return vis_rgb;
  }
  let l_min = min(${t}.x, ${t}.y);
  let l_max = max(l_min + 0.12, max(${t}.x, ${t}.y));
  let gain = max(0.2, ${t}.w);
  let vis_lum = dot(vis_rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
  // Shortest wavelength caret (lambda_min, highest energy) -> Blue/Violet; Mid -> Green; Longest (lambda_max) -> Red
  let l_b = mix(l_min, l_max, 0.17);
  let l_g = mix(l_min, l_max, 0.50);
  let l_r = mix(l_min, l_max, 0.83);
  let sb = em_channel_at(l_b, vis_rgb.b, temp_k, uv_aur, xray_synch, radio_hi, gamma_511);
  let sg = em_channel_at(l_g, vis_rgb.g, temp_k, uv_aur, xray_synch, radio_hi, gamma_511);
  let sr = em_channel_at(l_r, vis_rgb.r, temp_k, uv_aur, xray_synch, radio_hi, gamma_511);
  // Subtle spectral false-color contrast boost when the active window is narrowband
  let base_e = vec3<f32>(sr, sg, sb) * gain;
  let mean_e = (sr + sg + sb) * 0.333333;
  let vivid = mix(vec3<f32>(mean_e), base_e, 1.28);
  return max(vec3<f32>(0.0), vivid) + vec3<f32>(0.003, 0.005, 0.010) * clamp(vis_lum, 0.0, 0.25);
}
`}var _n=gn(`cam.em_sensor`);export{ft as A,st as C,ut as D,mt as E,ie as F,re as I,Pe as L,it as M,Re as N,pt as O,Ke as P,Fe as R,ct as S,Dt as T,en as _,an as a,Lt as b,sn as c,un as d,cn as f,fn as g,pn as h,on as i,ot as j,dt as k,mn as l,hn as m,tn as n,_n as o,dn as p,rn as r,gn as s,nn as t,ln as u,jt as v,At as w,Rt as x,zt as y,Q as z};
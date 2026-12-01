import{Ua as e,na as t,s_ as n}from"./src-Chs76gOh.js";import{t as r}from"./ClosureRegistry-x4wt2jX-.js";import{f as i}from"./canonicalMaterialLookup-DCUXgIze.js";import{H as a,Pt as o,U as s,V as c}from"./reactionCandidates-_4C1baxd.js";import{r as l}from"./standardFormationEnthalpy-Bko6to6A.js";import{i as u}from"./materialDynamicsBank-D5Hmubq3.js";import{i as d,n as f,r as p}from"./ulgPeerComputeCapabilities-C0iFDIF6.js";import{i as m}from"./hybridRigidSphDynamicsGpu-CSU8hYxI.js";import{i as h,n as g,r as _,t as v}from"./webgpuCompat-Cd24itW3.js";import{t as y}from"./simulationModuleRegistry-1bxWjkHc.js";/* empty css                      */import{i as b,n as x,r as S,t as C}from"./ulgEngineeringMaterialResolver-B94-3ew4.js";var w=b(),T=S(`Fe97Ni3`),E=C({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.34,innerRadiusM:.06,lengthM:.065,fillFactor:.52,count:1}),D=C({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.055,lengthM:1.85,fillFactor:1,count:1}),O=C({shape:`box`,materialId:`Fe97Ni3`,lengthM:.38,widthM:.24,heightM:.22,fillFactor:.62,count:1}),k=Number((E.massKg+D.massKg+O.massKg).toFixed(1)),A=C({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.975,innerRadiusM:.22,lengthM:.135,fillFactor:.4,count:8}),j=C({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.115,lengthM:1.62,fillFactor:1,count:4}),M=Number((A.iAxisKgM2+j.iAxisKgM2).toFixed(1)),N=Number((T.frictionMu*.78).toFixed(3)),P=101325,F=w.rSteamJKgK,I=1.3,ee=Object.freeze([[-2.75,.975,1],[-.7,.975,1],[1.35,.975,1],[3.4,.975,1],[4.9,.485,.975/.485],[6.35,.485,.975/.485],[-4.35,.485,.975/.485],[-5.75,.555,.975/.555],[-7.55,.5,.975/.5],[-8.95,.5,.975/.5],[-11.15,.5,.975/.5],[-12.55,.5,.975/.5]]),L=Object.freeze({xMain:1.35,yAx:.975,rCrankLp:.38,lMainLp:2.27,xCrossCenter:3.62,rEcc:.15,trunX:2.86,trunY:1.48,rLinkFoot:.34,rLinkTop:.28,lEccRod:1.5425,lRadBar:1.44,yCombTop:1.62,dropDy:.26,lUnion:.68,valveLeverFrac:.9116,xValveCenter:4.3,yValve:1.54,rCrankHp:.36,lMainHp:3.05,xHpCrossCenter:2.35}),te=Object.freeze([{name:`LP-Right`,isHp:!1,phase:0,boreM:.68,strokeM:.76,rCrank:L.rCrankLp,lMain:L.lMainLp},{name:`LP-Left`,isHp:!1,phase:Math.PI*.5,boreM:.68,strokeM:.76,rCrank:L.rCrankLp,lMain:L.lMainLp},{name:`HP-Inner`,isHp:!0,phase:Math.PI*.75,boreM:.6,strokeM:.72,rCrank:L.rCrankHp,lMain:L.lMainHp}]);function R(e,t,n,r,i){let a=t[0]-e[0],o=t[1]-e[1],s=Math.hypot(a,o);if(s<1e-7)return 0;let c=s-n,l=r+i;if(l<=0)return Math.abs(c);let u=c/(s*l);return e[0]+=a*u*r,e[1]+=o*u*r,t[0]-=a*u*i,t[1]-=o*u*i,Math.abs(c)}function z(e){return{phase:e,pPin:[L.xMain+L.rCrankLp*Math.cos(e),L.yAx+L.rCrankLp*Math.sin(e)],pCross:[L.xCrossCenter+L.rCrankLp*Math.cos(e),L.yAx],vCrossX:0,pEcc:[L.xMain+L.rEcc*Math.cos(e+Math.PI*.5),L.yAx+L.rEcc*Math.sin(e+Math.PI*.5)],pFoot:[L.trunX,L.trunY-L.rLinkFoot],vFoot:[0,0],pLinkTop:[L.trunX,L.trunY+L.rLinkTop],pDie:[L.trunX,L.trunY-.12],pCombTop:[L.xValveCenter,L.yCombTop],vCombTopX:0,pDrop:[L.xCrossCenter+L.rCrankLp*Math.cos(e),L.yAx-L.dropDy],pCombBot:[L.xValveCenter+L.rCrankLp*Math.cos(e),L.yAx-L.dropDy],vCombBotX:0,pValve:[L.xValveCenter,L.yValve],pRevArm:[3.35,1.84],pLiftBot:[3.52,1.5],maxConstraintErrM:0}}function B(e,t,n,r,i){let a=-t+e.phase,o=e.pCross[0],s=e.pFoot[0],c=e.pFoot[1],l=e.pCombTop[0],u=e.pCombBot[0];e.pPin[0]=L.xMain+L.rCrankLp*Math.cos(a),e.pPin[1]=L.yAx+L.rCrankLp*Math.sin(a),e.pEcc[0]=L.xMain+L.rEcc*Math.cos(a+Math.PI*.5),e.pEcc[1]=L.yAx+L.rEcc*Math.sin(a+Math.PI*.5),e.vCrossX+=r/k*i,e.pCross[0]+=e.vCrossX*i,e.pCross[1]=L.yAx,e.pFoot[0]+=e.vFoot[0]*i,e.pFoot[1]+=e.vFoot[1]*i,e.pCombTop[0]+=e.vCombTopX*i,e.pCombTop[1]=L.yCombTop,e.pCombBot[0]+=e.vCombBotX*i,e.pCombBot[1]=L.yAx-L.dropDy;let d=[L.trunX,L.trunY],f=Math.max(-1,Math.min(1,n/.75)),p=-f*.24,m=0;for(let t=0;t<16;t+=1){let n=R(e.pPin,e.pCross,L.lMainLp,0,1);e.pCross[1]=L.yAx,e.pCross[0]<e.pPin[0]+.5&&(e.pCross[0]=e.pPin[0]+L.lMainLp);let r=R(e.pEcc,e.pFoot,L.lEccRod,0,1),i=R(d,e.pFoot,L.rLinkFoot,0,1);e.pFoot[1]>L.trunY-.08&&(e.pFoot[1]=L.trunY-L.rLinkFoot);let a=L.trunX-e.pFoot[0],o=L.trunY-e.pFoot[1],s=Math.hypot(a,o)||L.rLinkFoot,c=a/s,l=o/s;e.pLinkTop[0]=L.trunX+c*L.rLinkTop,e.pLinkTop[1]=L.trunY+l*L.rLinkTop,e.pDie[0]=L.trunX+c*p,e.pDie[1]=L.trunY+l*p;let u=R(e.pDie,e.pCombTop,L.lRadBar,0,1);e.pCombTop[1]=L.yCombTop,e.pCombTop[0]<e.pDie[0]+.5&&(e.pCombTop[0]=e.pDie[0]+L.lRadBar),e.pDrop[0]=e.pCross[0],e.pDrop[1]=L.yAx-L.dropDy;let f=R(e.pDrop,e.pCombBot,L.lUnion,0,1);e.pCombBot[1]=L.yAx-L.dropDy,e.pCombBot[0]<e.pDrop[0]+.2&&(e.pCombBot[0]=e.pDrop[0]+L.lUnion),t===15&&(m=Math.max(n,r,i,u,f))}let h=L.valveLeverFrac;e.pValve[0]=e.pCombBot[0]+(e.pCombTop[0]-e.pCombBot[0])*h,e.pValve[1]=L.yValve;let g=-.35+f*.55;e.pRevArm[0]=3.55-.22*Math.cos(g),e.pRevArm[1]=1.88-.22*Math.sin(g),e.pLiftBot[0]=e.pDie[0]+(e.pCombTop[0]-e.pDie[0])*.42,e.pLiftBot[1]=e.pDie[1]+(e.pCombTop[1]-e.pDie[1])*.42;let _=i>1e-6?1/i:0;return e.vCrossX=(e.pCross[0]-o)*_,e.vFoot[0]=(e.pFoot[0]-s)*_,e.vFoot[1]=(e.pFoot[1]-c)*_,e.vCombTopX=(e.pCombTop[0]-l)*_,e.vCombBotX=(e.pCombBot[0]-u)*_,e.maxConstraintErrM=m,{xPistonRel:e.pCross[0]-L.xCrossCenter,vPistonMs:e.vCrossX,uValveM:e.pValve[0]-L.xValveCenter,maxConstraintErrM:m}}function ne({initialSpeedMs:e=0,initialBoilerBar:t=0,initialCutoffFrac:n=.35}={}){let r=.975,i=[z(te[0].phase),z(te[1].phase)],a=z(te[2].phase),o=P+Math.max(0,t)*1e5*.25,s=te.map(e=>{let t=Math.PI*.25*e.boreM*e.boreM,n=.08*t*e.strokeM,r=n+.5*t*e.strokeM,i=o*r/(F*580);return{...e,areaM2:t,vClearM3:n,pRearPa:o,pFrontPa:o,mRearKg:i,mFrontKg:i,vRearPrevM3:r,vFrontPrevM3:r,fPistonN:0,uValveM:0,xPistonRelM:0,vPistonMs:0}}),c=new Float32Array(152),l={wheelAngleRad:.35,wheelOmegaRadS:e/r,trainSpeedMs:e,distanceM:0,receiverPressurePa:P+Math.max(0,t)*1e5*.3,steamUsedKgS:0,exhaustSteamKgS:0,indicatedPowerW:0,instantPowerW:0,crankTorqueNm:0,tractiveEffortN:0,railAdhesionN:0,wheelSlipRatio:0,maxXpbdErrorM:0,lastCutoffFrac:n};function u(){c[4]=l.distanceM-Math.floor(l.distanceM/.75)*.75,c[5]=0,c[6]=1,c[7]=0;for(let e=0;e<12;e+=1){let[t,n,r]=ee[e],i=-l.wheelAngleRad*r,a=(2+e)*4;c[a+0]=t,c[a+1]=n,c[a+2]=Math.cos(i),c[a+3]=Math.sin(i)}for(let e=0;e<2;e+=1){let t=(14+e)*4;c[t+0]=i[e].pPin[0]-L.xMain,c[t+1]=i[e].pPin[1]-L.yAx,c[t+2]=1,c[t+3]=0}for(let e=0;e<2;e+=1){let t=(16+e)*4;c[t+0]=i[e].pCross[0]-L.xCrossCenter,c[t+1]=0,c[t+2]=1,c[t+3]=0}c[72]=s[2].xPistonRelM,c[73]=0,c[74]=1,c[75]=0;let e=(e,t,n)=>{let r=e*4;c[r+0]=t[0],c[r+1]=t[1],c[r+2]=n[0],c[r+3]=n[1]};for(let t=0;t<2;t+=1){let n=i[t];e(19+t,n.pPin,n.pCross),e(21+t,n.pPin,n.pEcc),e(23+t,n.pEcc,n.pFoot),e(25+t,n.pFoot,n.pLinkTop),e(27+t,n.pDie,n.pCombTop),e(29+t,n.pDrop,n.pCombBot),e(31+t,n.pCombBot,n.pCombTop),e(33+t,n.pRevArm,n.pLiftBot)}for(let e=0;e<2;e+=1){let t=(35+e)*4;c[t+0]=i[e].pValve[0]-L.xValveCenter,c[t+1]=0,c[t+2]=1,c[t+3]=0}return c}B(i[0],l.wheelAngleRad,n,0,.002),B(i[1],l.wheelAngleRad,n,0,.002),B(a,l.wheelAngleRad,n,0,.002),u();function d({dtTotalS:e=.05,boilerPressureGaugeBar:t=0,superheatTempK:n=650,regulatorFrac:o=0,cutoffFrac:c=.35,brakeFrac:d=0,gradePermille:p=0,railWetness:m=0,sandingOn:h=!1,trainMassTonnes:g=650,locoMassTonnes:_=229,adhesiveWeightTonnes:v=84}={}){let y=Math.max(.001,Math.min(.2,Number(e)||.05)),b=Math.max(0,Math.min(1,Number(o)||0)),x=Math.max(-.75,Math.min(.75,Number(c)||0)),S=Math.max(0,Math.min(1,Number(d)||0));l.lastCutoffFrac=x;let C=P+Math.max(0,Number(t)||0)*1e5,w=P+Math.max(0,C-P)*b**.85,T=Math.max(373.15,Number(n)||620),E=Math.max(4,Math.abs(l.wheelOmegaRadS)+6),D=Math.max(12,Math.min(48,Math.ceil(E*y/.045))),O=y/D,k=Math.max(.075,Math.min(.36,N-.165*m+(h?.115:0))),A=v*1e3*9.81*k,j=(_+g)*1e3,ee=_*1e3,te=g*1e3,R=M,z=0,ne=0,re=0,V=0,H=0,U=0,ie=.011,W=.055,ae=.48,G=Math.max(400,T-85);for(let e=0;e<D;e+=1){let e=B(i[0],l.wheelAngleRad,x,s[0].fPistonN,O),t=B(i[1],l.wheelAngleRad,x,s[1].fPistonN,O),n=B(a,l.wheelAngleRad,x,s[2].fPistonN,O);U=Math.max(U,e.maxConstraintErrM,t.maxConstraintErrM,n.maxConstraintErrM);let o=L.rCrankHp/L.rCrankLp,c=[e,t,{xPistonRel:n.xPistonRel*o,vPistonMs:n.vPistonMs*o,uValveM:n.uValveM}],u=P+(w-P)*.34;if(b>.05&&Math.abs(l.trainSpeedMs)<5.5&&l.receiverPressurePa<u){let e=(u-l.receiverPressurePa)*5*O;l.receiverPressurePa+=e,z+=Math.max(0,e*ae/(F*G))}let d=0,f=0;for(let e=0;e<3;e+=1){let t=s[e],n=c[e];t.xPistonRelM=n.xPistonRel,t.vPistonMs=n.vPistonMs,t.uValveM=n.uValveM;let r=.5*t.strokeM,i=Math.max(-r,Math.min(r,n.xPistonRel)),a=t.vClearM3+t.areaM2*(r+i),o=t.vClearM3+t.areaM2*(r-i);t.pRearPa=Math.max(P*.85,Math.min(C*1.15,t.pRearPa*(t.vRearPrevM3/a)**+I)),t.pFrontPa=Math.max(P*.85,Math.min(C*1.15,t.pFrontPa*(t.vFrontPrevM3/o)**+I)),t.vRearPrevM3=a,t.vFrontPrevM3=o;let u=n.uValveM,p=Math.max(0,Math.min(1,(-u-ie)/W)),m=Math.max(0,Math.min(1,(u-ie)/W)),h=Math.max(0,Math.min(1,(u-.002)/W)),g=Math.max(0,Math.min(1,(-u-.002)/W)),_=t.isHp?w:l.receiverPressurePa,v=t.isHp?l.receiverPressurePa:P*1.08,y=t.isHp?T:G,x=(t.isHp?240:210)*(b>.005);if(p>0&&_>t.pRearPa){let e=(_-t.pRearPa)*(1-Math.exp(-x*p*O));t.pRearPa+=e;let n=e*a/(F*y);t.isHp?z+=n:f-=n}if(h>0){let e=(v-t.pRearPa)*(1-Math.exp(-260*h*O));t.pRearPa+=e;let n=Math.max(0,-e*a/(F*y));t.isHp?f+=n:ne+=n}if(m>0&&_>t.pFrontPa){let e=(_-t.pFrontPa)*(1-Math.exp(-x*m*O));t.pFrontPa+=e;let n=e*o/(F*y);t.isHp?z+=n:f-=n}if(g>0){let e=(v-t.pFrontPa)*(1-Math.exp(-260*g*O));t.pFrontPa+=e;let n=Math.max(0,-e*o/(F*y));t.isHp?f+=n:ne+=n}if(b<=.005){let e=1-Math.exp(-24*O);t.pRearPa+=(P-t.pRearPa)*e,t.pFrontPa+=(P-t.pFrontPa)*e}let S=(t.pRearPa-t.pFrontPa)*t.areaM2;t.fPistonN=S;let E=-l.wheelAngleRad+t.phase,D=Math.sin(E),k=Math.cos(E),A=Math.max(.04,t.lMain*t.lMain-t.rCrank*t.rCrank*D*D),j=S*(t.rCrank*(D+t.rCrank*D*k/Math.sqrt(A)));d+=j,re+=Math.max(0,j*l.wheelOmegaRadS*O)}let m=f*F*G/ae;l.receiverPressurePa=Math.max(P,Math.min(w*.62,l.receiverPressurePa+m)),b<=.005&&(l.receiverPressurePa+=(P-l.receiverPressurePa)*(1-Math.exp(-6*O)));let h=(l.wheelOmegaRadS*r-l.trainSpeedMs)*145e4+d/r*.88,g=Math.max(-A,Math.min(A,h)),_=Math.sign(l.wheelOmegaRadS)*(2200+95*Math.abs(l.wheelOmegaRadS))+S*31e4*r*Math.tanh(l.wheelOmegaRadS*3),v=d-g*r-_;l.wheelOmegaRadS+=v/R*O,l.wheelOmegaRadS=Math.max(-30,Math.min(62,l.wheelOmegaRadS)),l.wheelAngleRad+=l.wheelOmegaRadS*O;let y=Math.abs(l.trainSpeedMs),E=Math.abs(l.trainSpeedMs)>.05?Math.sign(l.trainSpeedMs):0,D=ee/1e3*(16.5+.14*y+.0115*y*y)+te/1e3*(12+.095*y+.0042*y*y),k=j*9.81*(p*.001),M=S*32e4*Math.tanh(l.trainSpeedMs*2.5),N=g-E*D-k-M,oe=l.trainSpeedMs+N/j*O;Math.abs(l.trainSpeedMs)<.04&&Math.abs(g-k)<D+S*28e4?l.trainSpeedMs=0:l.trainSpeedMs=Math.max(-25,Math.min(50,oe)),l.distanceM+=l.trainSpeedMs*O,V+=d,H+=g}let oe=re/y;l.instantPowerW=oe,b<=.005||t<=.05?l.indicatedPowerW=0:l.indicatedPowerW+=(oe-l.indicatedPowerW)*Math.min(1,y*4.5),l.steamUsedKgS=Math.max(0,z/y),l.exhaustSteamKgS=Math.max(0,ne/y),l.crankTorqueNm=V/D,l.tractiveEffortN=H/D,l.railAdhesionN=A;let K=l.wheelOmegaRadS*r;return l.wheelSlipRatio=Math.max(0,Math.min(1,Math.abs(K-l.trainSpeedMs)/Math.max(1.8,Math.abs(K)))),l.maxXpbdErrorM=U,u(),f()}function f(){let e=l.indicatedPowerW/735.49875,t=Math.max(0,l.tractiveEffortN*l.trainSpeedMs/735.49875);return Object.freeze({wheelAngleRad:l.wheelAngleRad,wheelOmegaRadS:l.wheelOmegaRadS,wheelRpm:l.wheelOmegaRadS*60/(2*Math.PI),trainSpeedMs:l.trainSpeedMs,speedKmh:l.trainSpeedMs*3.6,distanceM:l.distanceM,receiverPressureBar:Math.max(0,(l.receiverPressurePa-P)*1e-5),hpChamberPeakBar:Math.max(0,(Math.max(s[2].pRearPa,s[2].pFrontPa)-P)*1e-5),lpChamberPeakBar:Math.max(0,(Math.max(s[0].pRearPa,s[0].pFrontPa,s[1].pRearPa,s[1].pFrontPa)-P)*1e-5),crankTorqueKNm:l.crankTorqueNm*.001,tractiveEffortKN:l.tractiveEffortN*.001,railAdhesionKN:l.railAdhesionN*.001,wheelSlipRatio:l.wheelSlipRatio,indicatedHP:e,drawbarHP:t,steamUsedKgS:l.steamUsedKgS,exhaustSteamKgS:l.exhaustSteamKgS,maxXpbdErrorM:l.maxXpbdErrorM,valveRightDisplacementMm:s[0].uValveM*1e3,pistonRightForceKN:s[0].fPistonN*.001})}return Object.freeze({step:d,getSnapshot:f,getMechBodiesData:()=>c,setSpeedMs:e=>{l.trainSpeedMs=Number(e)||0,l.wheelOmegaRadS=l.trainSpeedMs/r,u()}})}var re=`peercompute.ulg.chapelon-242a1-coal-steam.v1`,V=l([{formula:`C`,coefficient:1},{formula:`O2`,coefficient:1}],[{formula:`CO2`,coefficient:1}]),H=(o[5]||12.011)*.001,U=Math.round(Math.abs(Number(V?.enthalpyKjPerMol)||393.51)*1e3/H),ie=b(),W=Object.freeze({designation:`SNCF 242 A 1 (Chapelon 1946)`,whyte:`4-8-4 Northern (242)`,locoLengthM:17.77,totalLengthWithTenderM:27.33,trackGaugeM:1.435,locoMassKg:148e3,adhesiveMassKg:84e3,tenderMassKg:77e3,tenderWaterCapacityKg:34e3,tenderCoalCapacityKg:12e3,boilerPressureMaxBar:20,safetyValveBar:20.4,boilerBarrelDiaM:1.92,boilerWallThicknessM:.022,tubeLengthM:5.37,evapHeatingSurfaceM2:252.7,superheaterSurfaceM2:120.22,grateAreaM2:5,hpBoreM:.6,hpStrokeM:.72,lpBoreM:.68,lpStrokeM:.76,drivingWheelDiaM:1.95,leadingWheelDiaM:.97,trailingWheelDia1M:.97,trailingWheelDia2M:1.11,coalLowerHeatingValueJPerKg:U,maxDesignSpeedKmh:158,serviceSpeedKmh:130,peakIndicatedHP:5500}),ae=Object.freeze([-4.9,1.68,-.78]),G=Object.freeze([3.26,3.86,.78]),oe=Object.freeze({id:`chapelon-242a1-coal-steam-gpu`,lawNodeId:`law:chapelon-242a1-coal-steam-gpu`,orderConstraint:`after:gate2-reaction-lut-and-hybrid-sph`,adapterMode:c.COUPLED_CONTINUUM_SOLID,spatialAuthority:s.CANONICAL_SS_EPOCH,reads:Object.freeze([`hybrid-world-particles`,`hybrid-local-particles`,`gate2-reaction-lut`,`loco-structural-materials`]),writes:Object.freeze([`hybrid-world-particles`,`hybrid-local-particles`,`loco-exterior-plume`,`loco-structural-materials`]),accumulates:Object.freeze([`gate2-c-o2-co2-reactions`,`wcsph-h2o-vapor-harvest`,`compound-indicated-kw`]),conservedQuantities:Object.freeze([`fuel-carbon-mass`,`boiler-water-steam-mass`,`thermal-enthalpy`,`linear-momentum`]),validityDomain:Object.freeze({temperatureK:[275,2900],pressureBar:[0,26]}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,30]),fundamentalLaws:Object.freeze([`gate2-arrhenius-carbon-oxygen-combustion-c-o2-co2`,`stefan-boltzmann-and-fourier-copper-firebox-conduction`,`localized-wcsph-boiler-water-two-plateau-boiling`,`clausius-clapeyron-pressurized-water-saturation`,`kylchap-triple-blastpipe-smokebox-draft`,`chapelon-3cyl-compound-rankine-indicator-cycle`,`thin-wall-nickel-steel-boiler-hoop-stress`,`davis-train-resistance-and-coulomb-rail-adhesion`])}),K=Object.freeze({FE_BOILER:0,CU_FIREBOX:1,C_COAL:2,NI_SUPERHEAT:3,SN_BRONZE:4,H2O_FLUID:5}),se=Object.freeze([{id:0,symbol:`Fe`,engineeringId:`Fe97Ni3`,name:`Nickel-Steel Boiler & Rods (Fe-3%Ni-0.5%C)`},{id:1,symbol:`Cu`,engineeringId:`Cu`,name:`Copper Firebox & Thermic Syphons (Cu)`},{id:2,symbol:`C`,engineeringId:`C_coal`,name:`Bituminous Anzin Steam Coal (C)`},{id:3,symbol:`Ni`,engineeringId:`Ni71Mo16Cr7Fe5`,name:`Alloy-Steel Houlet Superheater`},{id:4,symbol:`Sn`,engineeringId:`Cu90Sn10`,name:`Phosphor-Bronze Axle Bearings (Cu-10%Sn)`},{id:5,symbol:`H2O`,engineeringId:`H2O`,name:`Pressurized Water & Steam (H₂O)`}]),ce=null;function le(){if(ce)return ce;let e=se.map(e=>{let t=S(e.engineeringId);return Object.freeze({...e,formula:t.formula,rhoSolid:t.rhoSolid,cpJKgK:t.cpJKgK,cpJkgK:t.cpJKgK,thermalCondWMK:t.thermalCondWMK,kTherm:t.thermalCondWMK,meltTempK:t.meltTempK,boilTempK:t.boilTempK,youngsModulusPa:t.youngsModulusPa,youngsGPa:t.youngsGPa,yieldMPa:t.yieldMPa,albedoLinear:t.albedoLinear,f0Rgb:t.f0Rgb,metallic:t.metallic,roughness:t.roughness,derivationLaw:t.derivationLaw,source:t.source})});return ce=Object.freeze(e),ce}var ue=5.0768,de=1659.793,fe=-45.854;function pe(e){let t=Math.max(.2,Math.min(45,Number(e)||1.01325));return de/(ue-Math.log10(t))-fe}function me(e){let t=pe(e),n=ie.tCritK,r=ie.tBoil1AtmK,i=Math.max(.05,Math.min(1,(n-t)/Math.max(10,n-r)));return ie.latentHeatVap1AtmJPerKg*i**.38}function he(){let{materialTable:e,reactionTable:t}=u([`C`,`O2`,`CO2`,`Cu`,`Fe`,`H2O`]),n=e.count,r=e.indexByKey.get(`c`),i=e.indexByKey.get(`o2`),a=e.indexByKey.get(`co2`),o=e.indexByKey.get(`cu`),s=e.indexByKey.get(`fe`),c=e.indexByKey.get(`h2o`),l=new Float32Array(n*n*4);for(let e=0;e<n*n;e+=1)l[e*4+0]=-1,l[e*4+1]=99999,l[e*4+2]=0,l[e*4+3]=0;let d=(e,r)=>{let i=(e*n+r)*4;l[i+0]=t.data[i+0],l[i+1]=t.data[i+1],l[i+2]=t.data[i+2],l[i+3]=t.data[i+3]};r!==void 0&&i!==void 0&&(d(r,i),d(i,r));let f=(t.reactions||[]).filter(e=>{let t=String(e.leftKey||``).toLowerCase(),n=String(e.rightKey||``).toLowerCase();return t===`c`&&n===`o2`||t===`o2`&&n===`c`});return{materialTable:e,reactionTable:Object.freeze({schema:t.schema,matCount:n,reactionCount:f.length,reactions:Object.freeze(f),data:l}),indices:Object.freeze({C:r,O2:i,CO2:a,Cu:o,Fe:s,H2O:c})}}function ge({materialTable:e=null,initialFireboxTempK:t=1520,initialBoilerBar:n=19.6,initialWaterLevelFrac:r=.72,damperFrac:i=.85,fidelityScale:a=1}={}){let o=(e?{materialTable:e}:he()).materialTable,s=o.materials[o.indexByKey.get(`cu`)],c=o.materials[o.indexByKey.get(`fe`)],l=.095,u=(2*l)**3*.96,d=pe(1.01325+Math.max(0,Number(n)||0)),f=Math.max(295,Number(t)||300),p=f<620,m=Math.max(.05,Math.min(.98,Number(r)||.72)),h=p?Math.min(f,310):Math.max(350,d-6),g=[],_=s.rhoSolid*(2*l)*(2*l)*.024,v=[-3.42,2.56,0];for(let e=-4.8;e<=-2.04;e+=.16)for(let t=-.66;t<=.661;t+=.165)g.push({localPos:[e-v[0],2.54-v[1],t-v[2]],radius:l,mass:_,restVol:u});for(let e=-.66;e<=.661;e+=.165)g.push({localPos:[-1.96-v[0],2.46-v[1],e-v[2]],radius:l,mass:_,restVol:u});for(let e=-4.55;e<=-2.25;e+=.19)for(let t of[-.3,.3])g.push({localPos:[e-v[0],2.72-v[1],t-v[2]],radius:l,mass:_,restVol:u});let y=[],b=c.rhoSolid*(2*l)*(2*l)*.022,x=[.64,2.46,0];for(let e=-1.86;e<=3.14;e+=.165)for(let t=-.66;t<=.661;t+=.165)y.push({localPos:[e-x[0],2.42-x[1],t-x[2]],radius:l,mass:b,restVol:u});for(let e=-1.65;e<=2.95;e+=.22)for(let t of[-.34,.34])y.push({localPos:[e-x[0],2.62-x[1],t-x[2]],radius:l,mass:b,restVol:u});let S=p?f:Math.max(h+20,Math.min(680,h+145)),C=p?f:Math.max(h+15,Math.min(620,h+55)),w=[{position:v,velocity:[0,0,0],materialKey:`Cu`,shape:`Box`,renderScale:.1,temperatureK:S,isStatic:!0,mass:0,particles:g},{position:x,velocity:[0,0,0],materialKey:`Fe`,shape:`Box`,renderScale:.1,temperatureK:C,isStatic:!0,mass:0,particles:y}],T=2421946,E=()=>(T=T*1664525+1013904223>>>0,T/4294967296),D=Math.max(.65,Math.min(1.65,Number(a)||1)),O=Math.round(380*D),k=Math.round(380*D),A=Math.round(860*D),j=[],M=[],N=g.length+y.length;for(let e=0;e<N;e+=1)M.push(3);for(let e=0;e<O;e+=1){let e=-4.76+E()*2.52,t=1.78+E()*.4,n=(E()-.5)*1.24,r=p?f:f*(.86+E()*.18);j.push({position:[e,t,n],velocity:[(E()-.5)*.1,0,(E()-.5)*.1],materialKey:`C`,radius:l,regime:2,temperatureK:r,meltFrac:0,isBath:!1}),M.push(0)}let P=i>.01;for(let e=0;e<k;e+=1){let e=P?-4.76+E()*2.52:3.2,t=P?1.74+E()*.44:1.72,n=P?(E()-.5)*1.24:(E()-.5)*.6;j.push({position:[e,t,n],velocity:[P?.6:0,P?.9:0,0],materialKey:P?`O2`:`CO2`,radius:l,regime:3,temperatureK:300,meltFrac:2,isBath:!1}),M.push(1)}let F=m<.24,I=F?Math.max(48,Math.round(A*m*1.15)):Math.max(120,Math.round(A*Math.min(1,m/.85)));for(let e=0;e<A;e+=1){if(e<I){let e=F?.55:-4.82,t=e+E()*(3.12-e),n=t<-1.96?2.66:2.54,r=F?2.72:2.72+m*.72,i=n+E()*Math.max(.14,r-n),a=(E()-.5)*1.42;j.push({position:[t,i,a],velocity:[(E()-.5)*.15,0,(E()-.5)*.15],materialKey:`H2O`,radius:l,regime:1,temperatureK:h,meltFrac:1,isBath:!0})}else j.push({position:[2.85+E()*.3,3.8,(E()-.5)*.6],velocity:[0,0,0],materialKey:`H2O`,radius:l,regime:3,temperatureK:h,meltFrac:2,isBath:!0});M.push(2)}return{rigidBodySpecs:w,freeFluidParticles:j,slotRoles:new Uint32Array(M),counts:Object.freeze({staticCu:g.length,staticFe:y.length,coal:O,o2:k,water:A,total:N+j.length})}}function _e({pAdmissionBar:e,pExhaustBar:t,cutoffFrac:n,crankAngleRad:r,gammaSteam:i=1.28,clearanceFrac:a=.08}){let o=Math.max(t,Number(e)||1),s=Math.max(1.013,Number(t)||1.08),c=Math.max(.1,Math.min(.82,Number(n)||.4)),l=a,u=(e,t)=>{if(t){if(e<=c)return o*(1-e/c*.04);let t=l+c,n=l+e,r=o*.96*(t/n)**+i,a=Math.max(0,(e-.92)/.08);return Math.max(s,r*(1-.45*a)+.45*a*s)}if(e>=.14)return s;let n=l+.14,r=l+e;return Math.min(o*.85,s*(n/r)**+i)},d=[];if(o<=s+1e-4){for(let e=0;e<24;e+=1)d.push([e/23,s]);for(let e=23;e>=0;--e)d.push([e/23,s]);return{mepBar:0,pFrontBar:s,pBackBar:s,netDeltaPBar:0,pvLoop:d}}let f=0;for(let e=0;e<24;e+=1){let t=e/23,n=u(t,!0),r=u(t,!1);f+=(n-r)/24,d.push([t,n])}for(let e=23;e>=0;--e){let t=e/23;d.push([t,u(t,!1)])}let p=(r%(Math.PI*2)+Math.PI*2)%(Math.PI*2),m=.5*(1-Math.cos(p)),h=p<Math.PI,g=u(m,h),_=u(1-m,!h),v=(g-_)*(h?1:-1);return{mepBar:Math.max(0,f),pFrontBar:g,pBackBar:_,netDeltaPBar:v,pvLoop:d}}function ve({boilerPressureGaugeBar:e=20,superheatTempK:t=673,regulatorFrac:n=.85,hpCutoffFrac:r=.42,lpCutoffFrac:i=.52,speedMs:a=36.11,crankAngleRad:o=0,startingValveOpen:s=!1}){let c=1.01325+Math.max(0,Number(e)||0),l=Math.max(0,Math.min(1,Number(n)||0)),u=Math.max(0,Number(a)||0),d=u/(Math.PI*W.drivingWheelDiaM)*60,f=1-Math.min(.28,d/520*.22),p=1.01325+(c-1.01325)*l*f,m=1.01325+.34*l*Math.min(1.4,u/36*.65+.35),h=Math.PI*.25*W.hpBoreM**2*W.hpStrokeM,g=Math.PI*.25*W.lpBoreM**2*W.lpStrokeM,_=2*g*Math.max(.15,i)/Math.max(.02,h*Math.max(.12,r)),v=m+(p-m)/(1+_**.85);s&&u<8&&(v=Math.max(v,Math.min(p*.62,1.01325+9.5*l)));let y=pe(c),b=Math.max(0,t-y),x=.76+.24*Math.min(1,b/180),S=_e({pAdmissionBar:p,pExhaustBar:v,cutoffFrac:r,crankAngleRad:o+Math.PI*.75}),C=_e({pAdmissionBar:v,pExhaustBar:m,cutoffFrac:i,crankAngleRad:o});_e({pAdmissionBar:v,pExhaustBar:m,cutoffFrac:i,crankAngleRad:o+Math.PI*.5});let w=Math.PI*W.drivingWheelDiaM,T=2*(S.mepBar*1e5)*h/w*x,E=4*(C.mepBar*1e5)*g/w*x,D=1+.06*Math.sin(o*6),O=Math.max(0,(T+E)*D),k=O*u*.001,A=k/.7457,j=A*.8,M=p*1e5/(461.5*Math.max(380,t)),N=u/w,P=2*Math.max(.08,N)*h*r*M*l;return s&&u<8&&(P*=1.35),P=Math.min(10.5,P),{pAdmHpBar:p,pReceiverBar:v,pExhLpBar:m,hpMepBar:S.mepBar,lpMepBar:C.mepBar,hpPvLoop:S.pvLoop,lpPvLoop:C.pvLoop,indicatedTractiveN:O,indicatedTractiveKN:O*.001,indicatedPowerKW:k,indicatedHP:A,drawbarHP:j,steamFlowKgS:P,superheatDeltaK:b,rpm:d}}function ye({particleCount:e=16384}={}){let t=Math.max(2048,Math.min(65536,Math.trunc(e/64)*64)),n=new Float32Array(t*12),r=242001,i=()=>(r=r*1664525+1013904223>>>0,r/4294967296);for(let e=0;e<t;e+=1){let r=e/t,a=e*12,o=1,s=4.35,c=4.4,l=0,u=420,d=i(),f=i();if(r<.08)o=0,s=-3.6,c=-50,l=0,u=300,d=0;else if(r<.42){o=1;let e=i();s=4.35-e*14.5,c=4.35+e*4,l=(i()-.5)*(.4+e*1.7),u=520-e*170}else if(r<.46)o=2,s=0,c=-50,l=0,u=300,d=0;else if(r<.94)if(o=3,f<.34){let t=e%3==0;s=t?1.98+i()*.74:4.72+i()*.86,c=t?1.15+(i()-.5)*.42:.975+(i()-.5)*.48,l=t?(i()-.5)*.42:(e%3==2?1.12:-1.12)+(i()-.5)*.42,u=t?650:500}else{let e=i();s=4.45-e*16.5,c=4.4+e*4.6,l=(i()-.5)*(.35+e*1.8),u=420-e*70}else o=4,s=-2.75+Math.floor(i()*4)*2.05,c=.08,l=i()<.5?-.72:.72,u=300,d=0;n[a+0]=s,n[a+1]=c,n[a+2]=l,n[a+3]=u,n[a+4]=0,n[a+5]=0,n[a+6]=0,n[a+7]=o,n[a+8]=d,n[a+9]=f,n[a+10]=0,n[a+11]=0}return n}function be({elementCount:e=4096}={}){let t=Math.max(1024,Math.min(24576,Math.trunc(e/64)*64)),n=new Float32Array(t*16),r=0,i=(e,i,a,o,s,c,l,u,d,f,p,m,h,g)=>{if(r>=t)return;let _=r*16;n[_+0]=e,n[_+1]=i,n[_+2]=a,n[_+3]=o,n[_+4]=s,n[_+5]=c,n[_+6]=l,n[_+7]=u,n[_+8]=d,n[_+9]=f,n[_+10]=p,n[_+11]=m,n[_+12]=h,n[_+13]=g,n[_+14]=0,n[_+15]=0,r+=1},a=Math.floor(t*.25);for(let e=0;e<a;e+=1){let t=e/Math.max(1,a),n=-4.9+e%24*(2.75/24),r=t*Math.PI*18,o=e%5==0;i(n,o?3.55:1.85+Math.abs(Math.sin(r))*1.65,o?Math.cos(r)*.78:(Math.cos(r)>=0?1:-1)*.84,.085,0,1,0,.016,480,.2,80,0,K.CU_FIREBOX,0)}let o=Math.floor(t*.38);for(let e=0;e<o;e+=1){let t=-2.1+e/Math.max(1,o)*5.37,n=e%3!=0,r=e*.618034*Math.PI*2,a=n?.18+e%7/7*.56:.96;i(t,3.05+a*Math.sin(r),a*Math.cos(r),.085,0,Math.sin(r),Math.cos(r),.022,n?500:450,.25,45,0,K.FE_BOILER,n?2:1)}let s=Math.floor(t*.22);for(let e=0;e<s;e+=1){let t=e/Math.max(1,s);if(t<.65){let n=-1.6+t/.65*5.1,r=(e%7-3)*.22;i(n,3.35+e%3*.14,r,.075,1,0,0,.01,560,.25,36,0,K.NI_SUPERHEAT,3)}else{let t=e%3,n=e*.71*Math.PI*2,r=t===0?1.98+e%9/9*.74:4.72+e%9/9*.86,a=t===0?1.15:.975,o=t===0?0:t===1?-1.12:1.12,s=t===0?.34:.38;i(r,a+s*Math.sin(n),o+s*Math.cos(n),.075,0,Math.sin(n),Math.cos(n),.032,480,.28,18,0,K.NI_SUPERHEAT,4)}}let c=t-r;for(let e=0;e<c;e+=1){let t=-2.75+e%4*2.05,n=e&4?.72:-.72,r=e%3!=0,a=r?.98:.06;i(t+(e%5-2)*.05,a,n,.07,0,1,0,.04,320,.14,6,0,r?K.SN_BRONZE:K.FE_BOILER,5)}return{data:n,elementCount:t}}function xe(e){let t=new Float32Array(e.length*8);for(let n=0;n<e.length;n+=1){let r=e[n],i=n*8;t[i+0]=r.rhoSolid,t[i+1]=r.cpJKgK,t[i+2]=r.thermalCondWMK,t[i+3]=r.meltTempK,t[i+4]=r.yieldMPa,t[i+5]=r.youngsGPa,t[i+6]=r.boilTempK,t[i+7]=1}return t}var Se=`
struct LocoOpenParams {
  ctrl: vec4<f32>,    // x = coal_stoker, y = damper_frac, z = kylchap_draft, w = injector_frac
  thermo: vec4<f32>,  // x = dt_s, y = t_sat_k, z = tender_coal_ok, w = tender_water_ok
  flags: vec4<f32>,   // x = shovel_pulse, y = water_level_frac, z = allow_refill_water, w = unused
  ids0: vec4<u32>,    // x = particle_count, y = step_idx, z = c_mat, w = o2_mat
  ids1: vec4<u32>,    // x = co2_mat, y = cu_mat, z = fe_mat, w = h2o_mat
};

struct LocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,   // x = body_id, y = mass, z = mat_id, w = rest_vol
};

struct WorldPart {
  pos_r: vec4<f32>,   // xyz = pos, w = radius
  vel_b: vec4<f32>,   // xyz = vel, w = body_id
  thermo: vec4<f32>,  // x = temp_k, y = melt_frac, z = damage, w = regime
};

@group(0) @binding(0) var<uniform> op: LocoOpenParams;
@group(0) @binding(1) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read_write> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> slot_roles: array<u32>;
@group(0) @binding(4) var<storage, read_write> counters: array<atomic<u32>>;

fn oh11(v: u32) -> f32 {
  var x = v * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  x = (x >> 22u) ^ x;
  return f32(x & 0x00ffffffu) / 16777216.0;
}

@compute @workgroup_size(64)
fn step_loco_open_system(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= op.ids0.x) { return; }

  var wp = world_parts[i];
  var lp = local_parts[i];
  let role = slot_roles[i];
  let mat_id = u32(round(lp.pmeta.z));
  let reg = u32(round(wp.thermo.w));
  let dt = max(0.001, op.thermo.x);
  let stoker = op.ctrl.x;
  let damper = op.ctrl.y;
  let draft = max(0.0, op.ctrl.z);
  let injector = op.ctrl.w;
  let t_sat = op.thermo.y;
  let coal_ok = op.thermo.z > 0.5;
  let water_ok = op.thermo.w > 0.5;
  let shovel = op.flags.x > 0.5;
  let allow_refill = op.flags.z > 0.5;

  let c_mat = op.ids0.z;
  let o2_mat = op.ids0.w;
  let co2_mat = op.ids1.x;
  let cu_mat = op.ids1.y;
  let fe_mat = op.ids1.z;
  let h2o_mat = op.ids1.w;

  let r1 = oh11(i * 3u + op.ids0.y * 17u + 11u);
  let r2 = oh11(i * 7u + op.ids0.y * 31u + 53u);
  let r3 = oh11(i * 13u + op.ids0.y * 47u + 97u);

  // ---- ROLE 3: STATIC COPPER FIREBOX CROWN SHEET & STEEL FIRETUBES ----
  // Pure telemetry readout — zero temperature overrides!
  if (role == 3u) {
    let tk_u = u32(clamp(wp.thermo.x, 0.0, 9999.0));
    if (mat_id == cu_mat) {
      atomicMax(&counters[8], tk_u);
      atomicAdd(&counters[12], tk_u);
      atomicAdd(&counters[13], 1u);
    } else if (mat_id == fe_mat) {
      atomicMax(&counters[9], tk_u);
    }
    return;
  }

  // ---- ROLE 0 & 1: STOKER COAL (C), ASHPAN AIR (O2), & PRODUCED COMBUSTION EXHAUST (CO2) ----
  if (role == 0u || role == 1u) {
    if (mat_id == co2_mat) {
      let in_park = (wp.pos_r.x > 3.12 && wp.thermo.x < 330.0);
      if (!in_park) {
        atomicAdd(&counters[2], 1u);
        atomicMax(&counters[11], u32(clamp(wp.thermo.x, 0.0, 9999.0)));
        // Real Kylchap smokebox suction pulls hot CO2 gently across the firebox brick arch, then swiftly down the 5.37 m firetubes!
        let roof_y = select(2.36, 2.48, wp.pos_r.x < -1.96);
        let max_vx = select(12.0, 4.2, wp.pos_r.x < -2.05);
        if (wp.pos_r.y < roof_y + 0.16) {
          wp.vel_b.x = clamp(wp.vel_b.x + (2.4 + draft * 10.0) * dt, -1.5, max_vx);
          if (wp.pos_r.y > roof_y) {
            wp.vel_b.y = min(wp.vel_b.y, -0.20);
          }
        } else {
          wp.vel_b.x = clamp(wp.vel_b.x + (2.5 + draft * 8.0) * dt, -2.0, 12.0);
        }
        // Keep firetube flue gas strictly sealed inside the 1.92 m circular boiler barrel (x > -2.02, y >= 2.24, r <= 0.76)!
        if (wp.pos_r.x > -2.02) {
          wp.pos_r.y = max(2.24, wp.pos_r.y);
          let dy_b = wp.pos_r.y - 3.05;
          let max_z_b = sqrt(max(0.06, 0.74 * 0.74 - dy_b * dy_b));
          wp.pos_r.z = clamp(wp.pos_r.z, -max_z_b, max_z_b);
        }
      }

      // Smokebox flue exit (x > 3.04 m) or top vent -> recycle through physical stoker / ashpan ports!
      if (wp.pos_r.x > 3.04 || wp.pos_r.y > 3.68 || in_park) {
        if (!in_park) {
          atomicAdd(&counters[5], 1u); // Live CO2 exhaust leaving smokebox into Triple Kylchap chimney!
        }
        if (role == 0u) {
          // Mechanical Coal Stoker port: drops fresh cold 360 K Carbon (C) onto grate ONLY if stoker ON & tender has coal!
          if ((stoker > 0.02 || shovel) && coal_ok) {
            if (!in_park || r1 < clamp(stoker * 0.35 + select(0.0, 0.65, shovel), 0.05, 0.95)) {
              wp.pos_r = vec4<f32>(-4.76 + r1 * 2.42, 1.82 + r2 * 0.28, (r3 - 0.5) * 1.24, wp.pos_r.w);
              wp.vel_b = vec4<f32>(0.25, -0.35, 0.0, -1.0);
              wp.thermo = vec4<f32>(360.0, 0.0, 0.0, 2.0); // Cold fresh coal (must heat > 720 K via neighbors!)
              lp.pmeta.z = f32(c_mat);
            }
          } else {
            // Stoker OFF -> stays parked dormant outside firebox (fire burns down naturally!)
            wp.pos_r = vec4<f32>(3.20, 1.72, (r3 - 0.5) * 0.6, wp.pos_r.w);
            wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, -1.0);
            wp.thermo = vec4<f32>(300.0, 2.0, 0.0, 3.0);
          }
        } else {
          // Ashpan Air Damper port: admits fresh 300 K ambient O2 ONLY when damperFrac > 0.01!
          if (damper > 0.01) {
            if (!in_park || r1 < clamp(damper * 0.55 + draft * 0.25, 0.08, 0.95)) {
              wp.pos_r = vec4<f32>(-4.76 + r1 * 2.42, 1.74 + r2 * 0.18, (r3 - 0.5) * 1.24, wp.pos_r.w);
              wp.vel_b = vec4<f32>(0.35 + draft * 0.6, 0.8 + damper * (1.2 + draft * 2.2), 0.0, -1.0);
              wp.thermo = vec4<f32>(300.0, 2.0, 0.0, 3.0); // Ambient 300 K Oxygen!
              lp.pmeta.z = f32(o2_mat);
            }
          } else {
            // Choked air damper -> ZERO O2 enters firebox!
            wp.pos_r = vec4<f32>(3.20, 1.72, (r3 - 0.5) * 0.6, wp.pos_r.w);
            wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, -1.0);
            wp.thermo = vec4<f32>(300.0, 2.0, 0.0, 3.0);
          }
        }
      }
    } else if (mat_id == c_mat) {
      // Solid Carbon coal chunk on grate!
      let on_grate = (wp.pos_r.x < -1.85 && wp.pos_r.y < 2.42);
      if (on_grate) {
        atomicAdd(&counters[0], 1u);
        atomicMax(&counters[7], u32(clamp(wp.thermo.x, 0.0, 9999.0)));
        // Gentle Hulson grate containment + stoker slow forward creep
        if (stoker > 0.02) {
          wp.vel_b.x = clamp(wp.vel_b.x + stoker * 0.12 * dt, -1.5, 1.5);
        }
      } else {
        // Keep solid coal chunks physically retained behind the firebox brick arch/throatplate (x <= -2.05)
        wp.pos_r.x = min(wp.pos_r.x, -2.10 - r1 * 0.35);
        wp.pos_r.y = clamp(wp.pos_r.y, 1.78, 2.22);
        wp.vel_b = vec4<f32>(0.0, -0.2, 0.0, -1.0);
      }
    } else if (mat_id == o2_mat) {
      if (damper <= 0.01) {
        // Damper shut! Purge residual O2 out of grate cleanly so combustion halts honestly!
        wp.pos_r = vec4<f32>(3.20, 1.72, (r3 - 0.5) * 0.6, wp.pos_r.w);
        wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, -1.0);
        wp.thermo = vec4<f32>(300.0, 2.0, 0.0, 3.0);
        lp.pmeta.z = f32(co2_mat);
      } else {
        atomicAdd(&counters[1], 1u);
        // Upward air draft through coal bed on Hulson grate + gentle forward flue pull
        wp.vel_b.y = clamp(wp.vel_b.y + (0.9 + damper * (1.5 + draft * 2.5)) * dt, -2.0, 5.5);
        wp.vel_b.x = clamp(wp.vel_b.x + (1.2 + draft * 6.5) * dt, -1.5, 10.0);
        if (wp.pos_r.x > 3.04 || wp.pos_r.y > 2.45) {
          // Unreacted O2 swept out smokebox -> fresh ambient O2 drawn in under grate
          wp.pos_r = vec4<f32>(-4.76 + r1 * 2.42, 1.74 + r2 * 0.16, (r3 - 0.5) * 1.24, wp.pos_r.w);
          wp.vel_b = vec4<f32>(0.3, 0.8 + damper * 1.4, 0.0, -1.0);
          wp.thermo = vec4<f32>(300.0, 2.0, 0.0, 3.0);
        }
      }
    }

    world_parts[i] = wp;
    local_parts[i] = lp;
    return;
  }

  // ---- ROLE 2: PRESSURIZED WCSPH H2O BOILER WATER & REAL BOILED STEAM VAPOR ----
  if (role == 2u) {
    let is_parked_reserve = (reg == 3u && wp.pos_r.y > 3.74 && wp.pos_r.x > 2.75 && length(wp.vel_b.xyz) < 0.02);
    if (is_parked_reserve) {
      // Reserve water slot waiting for ACFI feedwater injector!
      if (injector > 0.02 && water_ok && allow_refill && r1 < injector * 0.18) {
        wp.pos_r = vec4<f32>(1.20 + r1 * 1.80, 2.84 + r2 * 0.28, (r3 - 0.5) * 1.16, wp.pos_r.w);
        wp.vel_b = vec4<f32>(-0.45, -0.35, 0.0, -1.0);
        wp.thermo = vec4<f32>(365.0, 1.0, 0.0, 1.0); // ACFI preheated 365 K liquid H2O!
        lp.pmeta.z = f32(h2o_mat);
        world_parts[i] = wp;
        local_parts[i] = lp;
      }
      return;
    }

    // Keep active boiler H2O strictly above the raised Copper firebox crown (y >= 2.64) & lower Steel firetubes (y >= 2.50)
    let min_h2o_y = select(2.50, 2.64, wp.pos_r.x < -1.96);
    if (wp.pos_r.y < min_h2o_y) {
      wp.pos_r.y = min_h2o_y + 0.02;
      wp.vel_b.y = abs(wp.vel_b.y) * 0.25;
    }

    if (reg == 3u) {
      // Real boiled H2O steam vapor rising buoyantly into the Steam Dome!
      atomicAdd(&counters[4], 1u);
      atomicAdd(&counters[10], u32(clamp(wp.thermo.x, 0.0, 9999.0)));
      if (wp.pos_r.y > 3.60) {
        // Harvest boiled steam entering the Steam Dome -> Houlet Superheater -> HP/LP Cylinders!
        atomicAdd(&counters[6], 1u);
        if (injector > 0.02 && water_ok && allow_refill) {
          // ACFI injector replenishes forward boiler barrel with 365 K liquid H2O
          wp.pos_r = vec4<f32>(1.15 + r1 * 1.85, 2.82 + r2 * 0.30, (r3 - 0.5) * 1.16, wp.pos_r.w);
          wp.vel_b = vec4<f32>(-0.4, -0.25, 0.0, -1.0);
          wp.thermo = vec4<f32>(365.0, 1.0, 0.0, 1.0);
        } else {
          // Injector OFF -> steam leaves boiler & water inventory physically drops!
          wp.pos_r = vec4<f32>(2.92 + r1 * 0.24, 3.80, (r3 - 0.5) * 0.5, wp.pos_r.w);
          wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, -1.0);
          wp.thermo = vec4<f32>(t_sat, 2.0, 0.0, 3.0);
        }
      }
    } else {
      // Active WCSPH Liquid Boiler Water!
      atomicAdd(&counters[3], 1u);
      atomicAdd(&counters[10], u32(clamp(wp.thermo.x, 0.0, 9999.0)));
      // Keep liquid strictly inside inner steel boiler barrel cylindrical envelope (r <= 0.80 m)!
      let b_dy = wp.pos_r.y - 3.05;
      let b_r = sqrt(b_dy * b_dy + wp.pos_r.z * wp.pos_r.z);
      if (b_r > 0.80) {
        let sc = 0.80 / b_r;
        wp.pos_r.y = 3.05 + b_dy * sc;
        wp.pos_r.z = wp.pos_r.z * sc;
      }
    }

    world_parts[i] = wp;
    local_parts[i] = lp;
  }
}
`,Ce=`
struct LocoSimUniforms {
  boiler: vec4<f32>,      // x = p_boiler_abs_bar, y = t_sat_k, z = superheat_k, w = gpu_co2_flue_norm
  fire: vec4<f32>,        // x = coal_stoker_rate, y = air_draft_norm, z = firebox_temp_k, w = gpu_steam_boil_norm
  motion: vec4<f32>,      // x = train_speed_ms, y = crank_angle_rad, z = regulator_frac, w = steam_flow_kg_s
  ctrl: vec4<f32>,        // x = dt_s, y = particle_count, z = wheel_slip_norm, w = brake_frac
};

struct LocoParticle {
  pos_t: vec4<f32>,       // xyz = world pos (loco frame), w = temp_k
  vel_sp: vec4<f32>,      // xyz = velocity, w = species (1=chimney CO2 smoke, 3=cyl+chimney steam, 4=spark)
  state: vec4<f32>,       // x = life, y = aux, z = emit_intensity, w = unused
};

struct WgPartSummary {
  totals: vec4<f32>,      // x = plume_active_sum, y = steam_count, z = spark_count, w = max_temp_k
};

@group(0) @binding(0) var<uniform> u: LocoSimUniforms;
@group(0) @binding(1) var<storage, read_write> parts: array<LocoParticle>;
@group(0) @binding(2) var<storage, read_write> wg_sums: array<WgPartSummary>;

var<workgroup> sh_sum: array<vec4<f32>, 64>;

fn hash11(p_in: u32) -> f32 {
  var x = p_in * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  x = (x >> 22u) ^ x;
  return f32(x) / 4294967295.0;
}

@compute @workgroup_size(64)
fn step_loco_particles(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;
  let count = u32(u.ctrl.y);

  var plume_act = 0.0;
  var steam_cnt = 0.0;
  var spark_cnt = 0.0;
  var max_t = 0.0;

  if (idx < count) {
    var pt = parts[idx];
    let sp = i32(round(pt.vel_sp.w));
    let dt = max(0.002, u.ctrl.x);
    let p_abs = u.boiler.x;
    let t_sat = u.boiler.y;
    let t_sup = u.boiler.z;
    let co2_flue = clamp(u.boiler.w, 0.0, 2.0);
    let draft = max(0.0, u.fire.y);
    let fire_t = u.fire.z;
    let v_train = u.motion.x;
    let crank = u.motion.y;
    let reg = u.motion.z;
    let steam_flow = u.motion.w;
    let slip = u.ctrl.z;
    let brake = u.ctrl.w;
    let r1 = hash11(idx * 3u + u32(crank * 100.0) + 17u);
    let r2 = hash11(idx * 7u + u32(crank * 137.0) + 53u);
    let r3 = hash11(idx * 13u + u32(crank * 71.0) + 97u);

    if (sp == 0 || sp == 2) {
      // Interior coal & boiler water are simulated and rendered zero-copy from ULG's canonical dynamicsSession!
      pt.pos_t.y = -50.0;
      pt.state.z = 0.0;
    } else if (sp == 1) {
      // ---- EXTERIOR TRIPLE KYLCHAP CHIMNEY CO2 SMOKE PLUME (strictly gated by GPU C+O2->CO2 flux!) ----
      var x = pt.pos_t.x;
      var y = pt.pos_t.y;
      var z = pt.pos_t.z;
      var t_k = pt.pos_t.w;
      let wind_x = -(2.4 + v_train * 0.58);
      let swirl = sin(x * 0.85 + crank * 2.0 + f32(idx % 17u)) * 1.3;
      x = x + wind_x * dt;
      y = y + (2.6 + steam_flow * 0.95 + co2_flue * 1.4 + (r1 - 0.35) * 1.5) * dt * max(0.20, 1.0 - (y - 4.3) / 7.8);
      z = z + (swirl + (r2 - 0.5) * 2.8) * dt;
      t_k = max(305.0, t_k - 85.0 * dt);

      if (x < -12.5 || y > 11.5 || y < 4.20) {
        if (co2_flue > 0.04) {
          x = 4.30 + (r1 - 0.5) * 0.55;
          y = 4.32 + r2 * 0.20;
          z = (r3 - 0.5) * 0.34;
          t_k = min(680.0, max(340.0, fire_t * 0.42));
          pt.state.z = clamp(co2_flue, 0.0, 1.35);
        } else {
          // Zero C+O2->CO2 flue exhaust -> chimney smoke vanishes honestly!
          y = -50.0;
          pt.state.z = 0.0;
        }
      }
      plume_act = pt.state.z;
      max_t = t_k;
      pt.pos_t = vec4<f32>(x, y, z, t_k);
    } else if (sp == 3) {
      // ---- CUTAWAY HP/LP CYLINDER ADMISSION STEAM & EXTERIOR 6-BEAT KYLCHAP STEAM PLUME ----
      var x = pt.pos_t.x;
      var y = pt.pos_t.y;
      var z = pt.pos_t.z;
      var t_k = pt.pos_t.w;
      let is_cyl = pt.state.y < 0.34;
      let p_norm = clamp((p_abs - 1.013) / 20.0, 0.0, 1.2);
      let chuff = 0.55 + 0.45 * abs(sin(crank * 3.0));

      if (is_cyl) {
        // Cutaway Inside HP (x=2.35, z=0) & Twin Outside LP (x=5.42, z=+-1.12) Cylinders!
        let is_hp = (idx % 3u) == 0u;
        let phase_c = select(select(-crank, -crank + 1.5708, (idx % 3u) == 2u), -crank + 2.3562, is_hp);
        let stroke = select(0.76, 0.72, is_hp);
        let x_center = select(5.42, 2.35, is_hp);
        let piston_x = x_center + 0.5 * stroke * cos(phase_c);
        x = mix(x_center - 0.46 * stroke, piston_x, r1);
        y = select(0.975, 1.15, is_hp) + (r2 - 0.5) * 0.42;
        z = select(select(-1.12, 1.12, (idx % 3u) == 2u), 0.0, is_hp) + (r3 - 0.5) * 0.40;
        t_k = select(mix(t_sat, t_sup, 0.45), t_sup, is_hp);
        pt.state.z = p_norm * reg;
      } else {
        // Exterior 6-beat billowing white steam plume from Triple Kylchap chimney!
        let steam_act = clamp((steam_flow / 4.5) + u.fire.w * 0.35, 0.0, 1.5) * p_norm;
        let blast_vy = (2.6 + steam_flow * 2.0 * chuff + (r2 - 0.35) * 2.0) * max(0.15, p_norm);
        let wind_x = -(2.4 + v_train * 0.58);
        let eddy_z = sin(x * 0.72 + crank * 3.0 + f32(idx % 23u)) * 1.75;
        x = x + wind_x * dt;
        y = y + blast_vy * dt * max(0.16, 1.0 - (y - 4.2) / 8.0);
        z = z + (eddy_z + (r1 - 0.5) * 3.2) * dt;
        t_k = max(365.0, t_k - 45.0 * dt);
        if (x < -15.5 || y > 12.2 || y < 4.18) {
          if (steam_act > 0.05) {
            x = 4.30 + (r1 - 0.5) * 0.60;
            y = 4.30 + r2 * 0.22;
            z = (r3 - 0.5) * 0.34;
            t_k = 440.0;
            pt.state.z = steam_act * (0.45 + 0.55 * chuff);
          } else {
            y = -50.0;
            pt.state.z = 0.0;
          }
        }
      }
      steam_cnt = select(0.0, 1.0, pt.state.z > 0.04);
      pt.pos_t = vec4<f32>(x, y, z, t_k);
    } else {
      // ---- SPECIES 4: RAIL-WHEEL SLIP & WESTINGHOUSE BRAKE SPARKS ----
      let spark_active = max(slip, brake * smoothstep(2.0, 12.0, v_train));
      var life = pt.state.x - dt * 2.2;
      var x = pt.pos_t.x;
      var y = pt.pos_t.y;
      var z = pt.pos_t.z;
      var vx = pt.vel_sp.x;
      var vy = pt.vel_sp.y;
      var vz = pt.vel_sp.z;

      if (life > 0.0) {
        x = x + vx * dt;
        y = max(0.02, y + vy * dt);
        z = z + vz * dt;
        vy = vy - 9.81 * dt;
      } else if (spark_active > 0.08 && r1 < spark_active * 0.55) {
        let axle = f32(idx % 4u);
        x = -2.75 + axle * 2.05;
        y = 0.08;
        z = select(-0.72, 0.72, (idx & 1u) == 0u);
        vx = -(4.5 + v_train * 0.55 + r2 * 5.5);
        vy = 1.6 + r3 * 3.6;
        vz = (r1 - 0.5) * 2.4;
        life = 0.22 + r2 * 0.35;
      } else {
        life = 0.0;
      }
      spark_cnt = select(0.0, 1.0, life > 0.01);
      pt.pos_t = vec4<f32>(x, y, z, select(300.0, 1850.0, life > 0.01));
      pt.vel_sp = vec4<f32>(vx, vy, vz, 4.0);
      pt.state.x = max(0.0, life);
      pt.state.z = life;
    }

    parts[idx] = pt;
  }

  sh_sum[lidx] = vec4<f32>(plume_act, steam_cnt, spark_cnt, max_t);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a = sh_sum[lidx];
      let b = sh_sum[lidx + stride];
      sh_sum[lidx] = vec4<f32>(a.x + b.x, a.y + b.y, a.z + b.z, max(a.w, b.w));
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    wg_sums[wid.x] = WgPartSummary(sh_sum[0]);
  }
}
`,we=`
struct LocoMatUniforms {
  loads: vec4<f32>,       // x = p_boiler_gauge_mpa, y = gpu_cu_crown_k, z = t_sat_k, w = superheat_k
  run: vec4<f32>,         // x = train_speed_ms, y = water_level_frac, z = dt_s, w = elem_count
  gas: vec4<f32>,         // x = gpu_firebox_gas_k, y = gpu_fe_tube_k, z = unused, w = unused
};

struct LocoMatRow {
  thermo: vec4<f32>,
  mech: vec4<f32>,
};

struct LocoMatElement {
  pos_rad: vec4<f32>,
  nrm_thk: vec4<f32>,
  state: vec4<f32>,       // x = temp_k, y = stress_norm, z = heat_flux_kwm2, w = damage
  info: vec4<f32>,        // x = mat_id, y = role, z = unused, w = unused
};

struct WgMatSummary {
  peaks: vec4<f32>,       // x = max_cu_firebox_k, y = max_fe_boiler_k, z = max_hoop_stress_norm, w = max_bearing_k
};

@group(0) @binding(0) var<uniform> u: LocoMatUniforms;
@group(0) @binding(1) var<storage, read> elems_in: array<LocoMatElement>;
@group(0) @binding(2) var<storage, read_write> elems_out: array<LocoMatElement>;
@group(0) @binding(3) var<storage, read> mat_lut: array<LocoMatRow>;
@group(0) @binding(4) var<storage, read_write> wg_sums: array<WgMatSummary>;

var<workgroup> sh_peaks: array<vec4<f32>, 64>;

@compute @workgroup_size(64)
fn step_loco_materials(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;
  let count = u32(u.run.w);

  var max_cu = 0.0;
  var max_fe = 0.0;
  var max_str = 0.0;
  var max_brg = 0.0;

  if (idx < count) {
    let cur = elems_in[idx];
    let left_i = select(idx - 1u, count - 1u, idx == 0u);
    let right_i = select(idx + 1u, 0u, idx + 1u >= count);
    let prev = elems_in[left_i];
    let next = elems_in[right_i];

    let mat_i = min(5u, u32(max(0.0, round(cur.info.x))));
    let role = i32(round(cur.info.y));
    let mat = mat_lut[mat_i];
    let dt = max(0.002, u.run.z);
    let p_mpa = max(0.0, u.loads.x);
    let gpu_cu_k = u.loads.y;
    let t_sat = u.loads.z;
    let t_sup = u.loads.w;
    let v_ms = u.run.x;
    let gpu_gas_k = u.gas.x;
    let gpu_fe_k = u.gas.y;

    var temp_k = cur.state.x;
    let melt_k = mat.thermo.w;
    let yield_mpa = max(20.0, mat.mech.x);
    let thick = max(0.006, cur.nrm_thk.w);

    // Fourier neighbor heat conduction along continuous plates/tubes
    let same_l = select(0.0, 1.0, abs(prev.info.y - cur.info.y) < 0.5 && length(prev.pos_rad.xyz - cur.pos_rad.xyz) < 0.85);
    let same_r = select(0.0, 1.0, abs(next.info.y - cur.info.y) < 0.5 && length(next.pos_rad.xyz - cur.pos_rad.xyz) < 0.85);
    let lap_t = same_l * (prev.state.x - temp_k) + same_r * (next.state.x - temp_k);
    let alpha_th = clamp(mat.thermo.z / max(1.0, mat.thermo.x * mat.thermo.y), 1e-6, 4e-4);
    let cond_dt = clamp(alpha_th * 140.0 * lap_t, -90.0, 90.0);

    var target_t = t_sat;
    var hoop_mpa = 0.0;
    var flux_kw = 0.0;

    if (role == 0) {
      // Copper Inner Firebox & Crown Sheet directly tracking ULG GPU dynamicsSession Copper crown plate temperature!
      target_t = gpu_cu_k;
      hoop_mpa = p_mpa * (0.96 / thick) * 0.55;
      flux_kw = max(0.0, (gpu_gas_k - temp_k) * 0.22);
      max_cu = temp_k;
    } else if (role == 1 || role == 2) {
      // Nickel-Steel Boiler Shell (role 1) & 5.37 m Firetubes (role 2): thin-wall hoop stress sigma = P * R / t!
      let tube_pos = clamp((cur.pos_rad.x + 2.10) / 5.37, 0.0, 1.0);
      target_t = select(t_sat + 6.0, mix(gpu_fe_k, t_sat + 15.0, tube_pos * 0.55), role == 2);
      hoop_mpa = p_mpa * (0.96 / thick);
      flux_kw = max(0.0, (gpu_fe_k - t_sat) * 0.12);
      max_fe = temp_k;
    } else if (role == 3 || role == 4) {
      // Houlet Alloy-Steel Superheater (role 3) & HP/LP Cylinders (role 4)
      target_t = select(mix(t_sat, t_sup, 0.72), t_sup + 18.0, role == 3);
      hoop_mpa = p_mpa * select(0.38 / thick, 0.14 / thick, role == 3) * 1.15;
      flux_kw = max(0.0, (t_sup - t_sat) * 0.16);
    } else {
      // Phosphor-Bronze Driving Axle Journal Bearings & Rail Tires: frictional heating with speed!
      target_t = 300.0 + v_ms * 1.95 + (v_ms * v_ms) * 0.022;
      hoop_mpa = 22.0 + v_ms * 1.1;
      max_brg = temp_k;
    }

    temp_k = clamp(temp_k + ((target_t - temp_k) * 1.1 + cond_dt) * dt, 275.0, melt_k);
    let therm_mpa = max(0.0, temp_k - 320.0) * 0.08;
    let yield_eff = yield_mpa * max(0.22, 1.0 - max(0.0, temp_k - 520.0) / max(350.0, melt_k - 450.0));
    let stress_norm = clamp((hoop_mpa + therm_mpa) / max(15.0, yield_eff), 0.0, 2.5);
    max_str = stress_norm;

    var out_e = cur;
    out_e.state = vec4<f32>(temp_k, stress_norm, flux_kw, select(0.0, 1.0, stress_norm > 1.0 || temp_k > melt_k * 0.85));
    elems_out[idx] = out_e;
  }

  sh_peaks[lidx] = vec4<f32>(max_cu, max_fe, max_str, max_brg);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      sh_peaks[lidx] = max(sh_peaks[lidx], sh_peaks[lidx + stride]);
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    wg_sums[wid.x] = WgMatSummary(sh_peaks[0]);
  }
}
`;function Te(t,{particleCount:n=16384,materialElementCount:r=4096,regulatorFrac:i=.78,hpCutoffFrac:a=.42,lpCutoffFrac:o=.52,coalStokerFrac:s=.75,damperFrac:c=.85,injectorFrac:l=.45,brakeFrac:u=0,trackGradePermille:d=0,trainConsistTonnes:f=650,wetRails:p=!1,sandingEnabled:h=!1,startingValveOpen:g=!1,initialBoilerBar:_=19.6,initialFireboxTempK:v=1520,initialSpeedKmh:y=95,initialWaterLevelFrac:b=.72,label:x=`ulg-sncf-242a1`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createLocomotive242A1SessionWebGpu requires a live WebGPU GPUDevice`);let S=le(),C=he(),w=Math.max(.7,Math.min(1.55,Math.sqrt(n/16384))),T=ge({materialTable:C.materialTable,initialFireboxTempK:v,initialBoilerBar:_,initialWaterLevelFrac:b,damperFrac:c,fidelityScale:w}),E=m(t,{materialTable:C.materialTable,reactionTable:C.reactionTable,rigidBodySpecs:T.rigidBodySpecs,freeFluidParticles:T.freeFluidParticles,enableBoxBounds:!0,boxMin:[...ae],boxMax:[...G],gravity:[0,-9.81,0],contactOmega:34,sphSoundSpeed:10.5,sphViscScale:1,sphTensionScale:.8,thermalGain:42,fractureGain:0,reactionGain:.56,waterBathThermal:!0,waterBathChemical:!1,bathConvectionNu:48,dragLinear:.14,maxSpeed:22,floorTempK:300,ceilingTempK:530,ambientTempK:300,floorHeatGain:.01,sphereRadius:0,sphereTempK:300,label:`${x}-core-boiler-sph`}),D=(C.indices.H2O*32+5)*4;function O(e){let n=pe(e),r=new Float32Array([n]);t.queue.writeBuffer(E.getResidentMaterialLutBuffer(),D,r)}O(1.01325+Math.max(0,Number(_)||0));let k=E.particleCount,A=Math.max(1,Math.ceil(k/64)),j=t.createBuffer({label:`${x}-open-u`,size:80,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),M=t.createBuffer({label:`${x}-slot-roles`,size:Math.max(16,T.slotRoles.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(M,0,T.slotRoles);let N=t.createBuffer({label:`${x}-open-cnt`,size:64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),P=t.createBuffer({label:`${x}-open-cnt-read`,size:64,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),F=new Uint32Array(16),I=t.createShaderModule({label:`${x}-open-wgsl`,code:Se}),ee=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),L=t.createComputePipeline({label:`${x}-open-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[ee]}),compute:{module:I,entryPoint:`step_loco_open_system`}}),te=t.createBindGroup({layout:ee,entries:[{binding:0,resource:{buffer:j}},{binding:1,resource:{buffer:E.getResidentWorldParticlesBuffer()}},{binding:2,resource:{buffer:E.getResidentLocalParticlesBuffer()}},{binding:3,resource:{buffer:M}},{binding:4,resource:{buffer:N}}]}),R=ye({particleCount:n}),z=R.length/12,B=Math.ceil(z/64),V=t.createBuffer({label:`${x}-parts`,size:R.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});t.queue.writeBuffer(V,0,R);let H=t.createBuffer({label:`${x}-part-u`,size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),U=t.createBuffer({label:`${x}-part-wg`,size:B*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),ie=t.createShaderModule({label:`${x}-part-wgsl`,code:Ce}),K=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),se=t.createComputePipeline({label:`${x}-part-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[K]}),compute:{module:ie,entryPoint:`step_loco_particles`}}),ce=t.createBindGroup({layout:K,entries:[{binding:0,resource:{buffer:H}},{binding:1,resource:{buffer:V}},{binding:2,resource:{buffer:U}}]}),ue=be({elementCount:r}),de=ue.elementCount,fe=Math.ceil(de/64),_e=xe(S),Te=t.createBuffer({label:`${x}-mat-lut`,size:_e.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(Te,0,_e);let Ee=t.createBuffer({label:`${x}-mat-a`,size:ue.data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),De=t.createBuffer({label:`${x}-mat-b`,size:ue.data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});t.queue.writeBuffer(Ee,0,ue.data),t.queue.writeBuffer(De,0,ue.data);let Oe=t.createBuffer({label:`${x}-mat-u`,size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),q=t.createBuffer({label:`${x}-mat-wg`,size:fe*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),J=t.createBuffer({label:`${x}-mat-wg-read`,size:fe*16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),ke=t.createShaderModule({label:`${x}-mat-wgsl`,code:we}),Ae=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),Y=t.createComputePipeline({label:`${x}-mat-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[Ae]}),compute:{module:ke,entryPoint:`step_loco_materials`}}),X=t.createBindGroup({layout:Ae,entries:[{binding:0,resource:{buffer:Oe}},{binding:1,resource:{buffer:Ee}},{binding:2,resource:{buffer:De}},{binding:3,resource:{buffer:Te}},{binding:4,resource:{buffer:q}}]}),Z=t.createBindGroup({layout:Ae,entries:[{binding:0,resource:{buffer:Oe}},{binding:1,resource:{buffer:De}},{binding:2,resource:{buffer:Ee}},{binding:3,resource:{buffer:Te}},{binding:4,resource:{buffer:q}}]}),Q=Math.max(0,Math.min(21,Number(_)||0)),je=pe(1.01325+Q),Me=Math.max(295,Number(v)||300),Ne=Me<620,Pe=Math.max(-.75,Math.min(.75,Number(a)||.42)),Fe=ne({initialSpeedMs:Math.max(-25,(Number(y)||0)/3.6),initialBoilerBar:Q,initialCutoffFrac:Pe}),Ie=t.createBuffer({label:`${x}-xpbd-mech-bodies`,size:608,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(Ie,0,Fe.getMechBodiesData());let $={regulatorFrac:Math.max(0,Math.min(1,Number(i)||0)),hpCutoffFrac:Pe,lpCutoffFrac:Math.max(-.75,Math.min(.75,Number(o)||.52)),coalStokerFrac:Math.max(0,Math.min(1.5,Number(s)||0)),damperFrac:Math.max(0,Math.min(1,Number(c)||0)),injectorFrac:Math.max(0,Math.min(1,Number(l)||0)),brakeFrac:Math.max(0,Math.min(1,Number(u)||0)),trackGradePermille:Math.max(-15,Math.min(20,Number(d)||0)),trainConsistTonnes:Math.max(0,Math.min(1600,Number(f)||650)),wetRails:!!p,sandingEnabled:!!h,startingValveOpen:!!g,fireboxTempK:Me,coalBedKg:Ne?220:420,tenderCoalKg:W.tenderCoalCapacityKg,tenderWaterKg:W.tenderWaterCapacityKg,boilerWaterLevelFrac:Math.max(.05,Math.min(.98,Number(b)||.72)),boilerWaterTempK:Ne?Math.min(Me,310):je,boilerPressureGaugeBar:Q,superheatTempK:Q>2?je+178:Ne?Me:je,safetyValveOpen:!1,kylchapDraftNorm:c>.01?.45:0,coalBurnRateKgPerHr:0,coalThermalMW:0,steamEvapRateKgS:0,thermalEfficiencyPct:0,speedMs:Math.max(0,(Number(y)||0)/3.6),distanceM:0,wheelAngleRad:0,wheelSlipRatio:0,davisDragKN:0,gradeForceKN:0,railAdhesionKN:0,gpuReactionEventCount:0,gpuDeltaReactions:0,gpuReactionRatePerS:0,gpuCoalParticleCount:T.counts.coal,gpuO2ParticleCount:c>.01?T.counts.o2:0,gpuCo2ParticleCount:0,gpuCo2FlueExitCount:0,gpuH2OLiquidCount:Math.round(T.counts.water*Math.min(1,(Number(b)||.72)/.85)),gpuH2OVaporCount:0,gpuSteamHarvestedCount:0,gpuMaxCoalTempK:Me,gpuMaxGasTempK:Me,gpuAvgWaterTempK:Ne?Math.min(Me,310):je,gpuMaxCopperFireboxK:Ne?Me:Math.min(860,Me*.48),gpuAvgCopperFireboxK:Ne?Me:Math.min(720,Me*.42),gpuMaxSteelBoilerK:Ne?Me:je,gpuPeakHoopStressNorm:Q*.017,gpuMaxBronzeBearingK:300+(Number(y)||0)/3.6*1.95,crownSheetOverheat:!1},Le=0,Re=0,ze=0,Be=!1,Ve=0,He=0,Ue=!1;function We(n){let r=n>0?Fe.step({dtTotalS:n,boilerPressureGaugeBar:$.boilerPressureGaugeBar,superheatTempK:$.superheatTempK,regulatorFrac:$.regulatorFrac,cutoffFrac:$.hpCutoffFrac,brakeFrac:$.brakeFrac,gradePermille:$.trackGradePermille,railWetness:$.wetRails?.92:0,sandingOn:$.sandingEnabled,trainMassTonnes:$.trainConsistTonnes,locoMassTonnes:(W.locoMassKg+W.tenderMassKg)*.001,adhesiveWeightTonnes:W.adhesiveMassKg*.001}):Fe.getSnapshot();t.queue.writeBuffer(Ie,0,Fe.getMechBodiesData());let i=ve({boilerPressureGaugeBar:$.boilerPressureGaugeBar,superheatTempK:$.superheatTempK,regulatorFrac:$.regulatorFrac,hpCutoffFrac:Math.max(.15,Math.abs($.hpCutoffFrac)),lpCutoffFrac:Math.max(.2,Math.abs($.lpCutoffFrac)),speedMs:Math.abs(r.trainSpeedMs),crankAngleRad:r.wheelAngleRad,startingValveOpen:$.startingValveOpen}),a=Math.max(0,r.steamUsedKgS),o=Math.max(0,r.indicatedHP),s=o*.73549875;if(n>0){let e=.22*$.damperFrac,t=Math.max(r.exhaustSteamKgS,a)/6.5*1.15*$.damperFrac;$.kylchapDraftNorm+=(e+t-$.kylchapDraftNorm)*Math.min(1,n*2.5);let i=$.tenderCoalKg>.5?$.coalStokerFrac*.85:0,o=Math.min($.tenderCoalKg,i*n);$.tenderCoalKg-=o,$.coalBedKg=Math.min(850,$.coalBedKg+o);let c=980*w,l=Math.min($.coalBedKg/Math.max(.05,n),Math.min(1.25,$.gpuReactionRatePerS/c*.88));$.coalBedKg=Math.max(0,$.coalBedKg-l*n),$.coalBurnRateKgPerHr=l*3600,$.coalThermalMW=l*W.coalLowerHeatingValueJPerKg*1e-6;let u=$.gpuReactionRatePerS>1?Math.min(2050,Math.max($.gpuMaxCoalTempK,$.gpuMaxGasTempK*.62)):Math.max(300,Math.min(2050,$.gpuMaxCoalTempK)*.85+300*.15);$.fireboxTempK+=(u-$.fireboxTempK)*Math.min(1,n*1.4);let d=1.01325+$.boilerPressureGaugeBar,f=me(d),p=pe(d),m=Math.max(0,$.gpuAvgCopperFireboxK-$.gpuAvgWaterTempK),h=Math.max(0,$.gpuMaxSteelBoilerK-$.gpuAvgWaterTempK),g=Math.min(1,$.gpuH2OLiquidCount/Math.max(1,T.counts.water*.35)),_=$.gpuSteamHarvestedCount*.42+$.gpuH2OVaporCount*.045,v=(m*.048+h*.022)*g,y=$.coalThermalMW>.05||_>.05?Math.min(26,Math.max(0,v+_*1.65)):0,b=$.tenderWaterKg>5?$.injectorFrac*11.5:0,x=y-b*4186*Math.max(0,$.boilerWaterTempK-365)*1e-6-($.boilerPressureGaugeBar>.05?.65:0);$.boilerWaterTempK+=($.gpuAvgWaterTempK-$.boilerWaterTempK)*Math.min(1,n*2),($.gpuH2OVaporCount>0||$.gpuSteamHarvestedCount>0||$.gpuAvgWaterTempK>=p-18)&&x>0?$.steamEvapRateKgS=x*1e6/f:$.steamEvapRateKgS=0;let S=0;$.boilerPressureGaugeBar>=W.safetyValveBar?($.safetyValveOpen=!0,S=($.boilerPressureGaugeBar-W.safetyValveBar+.15)*8.5):$.boilerPressureGaugeBar<W.boilerPressureMaxBar-.2&&($.safetyValveOpen=!1);let C=($.steamEvapRateKgS-a-S)/26*n;$.boilerPressureGaugeBar=Math.max(0,Math.min(22.2,$.boilerPressureGaugeBar+C));let E=pe(1.01325+$.boilerPressureGaugeBar),D=Math.max(E,$.gpuMaxGasTempK*.85),O=$.boilerPressureGaugeBar>.3?E+Math.min(205,Math.max(0,(D-E)*.2*(.45+.55*Math.min(1,a/3)))):$.boilerWaterTempK;$.superheatTempK+=(O-$.superheatTempK)*Math.min(1,n*1.4);let k=(a+S)*n,A=Math.min($.tenderWaterKg,b*n);$.tenderWaterKg=Math.max(0,$.tenderWaterKg-A);let j=Math.max(.04,Math.min(.98,$.gpuH2OLiquidCount/Math.max(1,T.counts.water)));$.boilerWaterLevelFrac+=(j-$.boilerWaterLevelFrac)*Math.min(1,n*1.5),$.boilerWaterLevelFrac=Math.max(.04,Math.min(.98,$.boilerWaterLevelFrac+(A-k)/8500)),$.crownSheetOverheat=$.gpuAvgCopperFireboxK>920||$.boilerWaterLevelFrac<.24&&$.gpuMaxCopperFireboxK>950,$.speedMs=r.trainSpeedMs,$.distanceM=r.distanceM,$.wheelAngleRad=r.wheelAngleRad,$.wheelSlipRatio=r.wheelSlipRatio;let M=W.locoMassKg+W.tenderMassKg+$.trainConsistTonnes*1e3,N=Math.abs($.speedMs);$.davisDragKN=((W.locoMassKg+W.tenderMassKg)*.001*(16.5+.14*N+.0115*N*N)+$.trainConsistTonnes*(12+.095*N+.0042*N*N))*.001,$.gradeForceKN=M*9.81*($.trackGradePermille*.001)*.001,$.railAdhesionKN=r.railAdhesionKN,$.thermalEfficiencyPct=$.coalThermalMW>.25?Math.min(16.5,s*.001/$.coalThermalMW*100):0}return Object.freeze({schema:re,designation:W.designation,stepIndex:Ve,simTimeS:He,regulatorFrac:$.regulatorFrac,cutoffFrac:$.hpCutoffFrac,hpCutoffFrac:$.hpCutoffFrac,lpCutoffFrac:$.lpCutoffFrac,coalStokerFrac:$.coalStokerFrac,damperFrac:$.damperFrac,injectorFrac:$.injectorFrac,brakeFrac:$.brakeFrac,trackGradePermille:$.trackGradePermille,trainConsistTonnes:$.trainConsistTonnes,wetRails:$.wetRails,sandingEnabled:$.sandingEnabled,startingValveOpen:$.startingValveOpen,coreDynamicsActive:!0,xpbdMechanicsActive:!0,coreReactionEquation:C.reactionTable.reactions[0]?.equation||`C + O2 -> CO2`,coreParticleCount:k,reactionEventCount:$.gpuReactionEventCount,deltaReactions:$.gpuDeltaReactions,reactionRatePerS:$.gpuReactionRatePerS,gpuCoalParticleCount:$.gpuCoalParticleCount,gpuO2ParticleCount:$.gpuO2ParticleCount,gpuCo2ParticleCount:$.gpuCo2ParticleCount,gpuCo2FlueExitCount:$.gpuCo2FlueExitCount,gpuH2OLiquidCount:$.gpuH2OLiquidCount,gpuH2OVaporCount:$.gpuH2OVaporCount,gpuSteamHarvestedCount:$.gpuSteamHarvestedCount,gpuAvgWaterTempK:$.gpuAvgWaterTempK,fireboxTempK:$.fireboxTempK,coalBedKg:$.coalBedKg,tenderCoalKg:$.tenderCoalKg,tenderWaterKg:$.tenderWaterKg,coalBurnRateKgPerHr:$.coalBurnRateKgPerHr,coalThermalMW:$.coalThermalMW,kylchapDraftNorm:$.kylchapDraftNorm,boilerWaterLevelFrac:$.boilerWaterLevelFrac,boilerWaterTempK:$.boilerWaterTempK,boilerPressureGaugeBar:$.boilerPressureGaugeBar,superheatTempK:$.superheatTempK,superheatTempC:$.superheatTempK-273.15,steamEvapRateKgS:$.steamEvapRateKgS,steamFlowKgS:a,safetyValveOpen:$.safetyValveOpen,crownSheetOverheat:$.crownSheetOverheat,thermalEfficiencyPct:$.thermalEfficiencyPct,pAdmHpBar:r.hpChamberPeakBar,pReceiverBar:r.receiverPressureBar,pExhLpBar:i.pExhLpBar,hpMepBar:i.hpMepBar,lpMepBar:i.lpMepBar,hpPvLoop:i.hpPvLoop,lpPvLoop:i.lpPvLoop,crankTorqueKNm:r.crankTorqueKNm,maxXpbdErrorM:r.maxXpbdErrorM,valveRightDisplacementMm:r.valveRightDisplacementMm,pistonRightForceKN:r.pistonRightForceKN,indicatedTractiveKN:Math.abs(r.tractiveEffortKN),indicatedPowerKW:s,indicatedHP:o,drawbarHP:r.drawbarHP,speedMs:$.speedMs,speedKmh:$.speedMs*3.6,distanceKm:$.distanceM*.001,wheelAngleRad:$.wheelAngleRad,wheelRpm:r.wheelRpm,wheelSlipRatio:$.wheelSlipRatio,davisDragKN:$.davisDragKN,gradeForceKN:$.gradeForceKN,railAdhesionKN:$.railAdhesionKN,particleCount:z,materialElementCount:de,gpuMaxCopperFireboxK:$.gpuMaxCopperFireboxK,gpuMaxSteelBoilerK:$.gpuMaxSteelBoilerK,gpuPeakHoopStressNorm:$.gpuPeakHoopStressNorm,gpuMaxBronzeBearingK:$.gpuMaxBronzeBearingK,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let Ge=We(0);function Ke(e={}){if(Number.isFinite(Number(e.regulatorFrac))&&($.regulatorFrac=Math.max(0,Math.min(1,Number(e.regulatorFrac)))),Number.isFinite(Number(e.cutoffFrac))){let t=Math.max(-.75,Math.min(.75,Number(e.cutoffFrac)));$.hpCutoffFrac=t,$.lpCutoffFrac=t}Number.isFinite(Number(e.hpCutoffFrac))&&($.hpCutoffFrac=Math.max(-.75,Math.min(.75,Number(e.hpCutoffFrac)))),Number.isFinite(Number(e.lpCutoffFrac))&&($.lpCutoffFrac=Math.max(-.75,Math.min(.75,Number(e.lpCutoffFrac)))),Number.isFinite(Number(e.coalStokerFrac))&&($.coalStokerFrac=Math.max(0,Math.min(1.5,Number(e.coalStokerFrac)))),Number.isFinite(Number(e.damperFrac))&&($.damperFrac=Math.max(0,Math.min(1,Number(e.damperFrac)))),Number.isFinite(Number(e.injectorFrac))&&($.injectorFrac=Math.max(0,Math.min(1,Number(e.injectorFrac)))),Number.isFinite(Number(e.brakeFrac))&&($.brakeFrac=Math.max(0,Math.min(1,Number(e.brakeFrac)))),Number.isFinite(Number(e.trackGradePermille))&&($.trackGradePermille=Math.max(-15,Math.min(20,Number(e.trackGradePermille)))),Number.isFinite(Number(e.trainConsistTonnes))&&($.trainConsistTonnes=Math.max(0,Math.min(1600,Number(e.trainConsistTonnes)))),e.wetRails!==void 0&&($.wetRails=!!e.wetRails),e.sandingEnabled!==void 0&&($.sandingEnabled=!!e.sandingEnabled),e.startingValveOpen!==void 0&&($.startingValveOpen=!!e.startingValveOpen),Ge=We(0)}function qe(e=85){let t=Math.min($.tenderCoalKg,Math.max(0,Number(e)||85));$.tenderCoalKg-=t,$.coalBedKg=Math.min(850,$.coalBedKg+t),Re=4,Ge=We(0)}async function Je({substeps:e=4,dtS:n=.08,readTelemetry:r=!1}={}){if(Ue)return Ge;Ve+=1,He+=n;let i=1.01325+$.boilerPressureGaugeBar,a=pe(i);O(i);let o=r||Ve%4==0,s=Math.max(2,Math.min(6,Math.trunc(e))),c=await E.step({dt:1/180,substeps:s,readTelemetry:o});if(o&&c){let e=Number(c.reactionEventCount)||0,t=Math.max(0,e-Le);Le=e,$.gpuReactionEventCount=e,$.gpuDeltaReactions=t;let i=t/Math.max(.02,n*(r?1:4));$.gpuReactionRatePerS=$.gpuReactionRatePerS*.45+i*.55}let l=new ArrayBuffer(80);new Float32Array(l,0,12).set([$.coalStokerFrac,$.damperFrac,$.kylchapDraftNorm,$.injectorFrac,n,a,+($.tenderCoalKg>.5),+($.tenderWaterKg>5),+(Re>0),$.boilerWaterLevelFrac,+($.boilerWaterLevelFrac<.88),0]),new Uint32Array(l,48,8).set([k,Ve,C.indices.C,C.indices.O2,C.indices.CO2,C.indices.Cu,C.indices.Fe,C.indices.H2O]),t.queue.writeBuffer(j,0,l),t.queue.writeBuffer(N,0,F),Re>0&&--Re;let u=Math.min(1.6,$.gpuCo2FlueExitCount/6+$.gpuReactionRatePerS/120),d=Math.min(1.6,$.gpuSteamHarvestedCount/4+$.gpuH2OVaporCount/60),f=new Float32Array(16);f.set([i,a,$.superheatTempK,u],0),f.set([$.coalStokerFrac,$.kylchapDraftNorm,$.fireboxTempK,d],4),f.set([$.speedMs,$.wheelAngleRad,$.regulatorFrac,Ge.steamFlowKgS],8),f.set([n/Math.max(1,e),z,$.wheelSlipRatio,$.brakeFrac],12),t.queue.writeBuffer(H,0,f);let p=new Float32Array(12);p.set([$.boilerPressureGaugeBar*.1,$.gpuMaxCopperFireboxK,a,$.superheatTempK],0),p.set([$.speedMs,$.boilerWaterLevelFrac,n/Math.max(1,e),de],4),p.set([$.gpuMaxGasTempK,$.gpuMaxSteelBoilerK,0,0],8),t.queue.writeBuffer(Oe,0,p);let m=t.createCommandEncoder({label:`${x}-step`}),h=m.beginComputePass();h.setPipeline(L),h.setBindGroup(0,te),h.dispatchWorkgroups(A),h.end();let g=Math.max(1,Math.min(8,Math.trunc(e)));for(let e=0;e<g;e+=1){let e=m.beginComputePass();e.setPipeline(se),e.setBindGroup(0,ce),e.dispatchWorkgroups(B),e.end();let t=m.beginComputePass();t.setPipeline(Y),t.setBindGroup(0,ze===0?X:Z),t.dispatchWorkgroups(fe),t.end(),ze=1-ze}let _=o&&!Be&&P.mapState===`unmapped`&&J.mapState===`unmapped`;if(_&&(m.copyBufferToBuffer(N,0,P,0,64),m.copyBufferToBuffer(q,0,J,0,fe*16)),t.queue.submit([m.finish()]),_){Be=!0;try{await Promise.all([P.mapAsync(GPUMapMode.READ),J.mapAsync(GPUMapMode.READ)]);let e=new Uint32Array(P.getMappedRange());$.gpuCoalParticleCount=e[0],$.gpuO2ParticleCount=e[1],$.gpuCo2ParticleCount=e[2],$.gpuH2OLiquidCount=e[3],$.gpuH2OVaporCount=e[4],$.gpuCo2FlueExitCount=e[5],$.gpuSteamHarvestedCount=e[6],e[7]>200?$.gpuMaxCoalTempK=e[7]:$.gpuMaxCoalTempK=Math.max(300,$.gpuMaxCoalTempK-25*n),e[8]>200&&($.gpuMaxCopperFireboxK=e[8]),e[9]>200&&($.gpuMaxSteelBoilerK=e[9]);let t=e[3]+e[4];t>0&&($.gpuAvgWaterTempK=e[10]/t),e[11]>200?$.gpuMaxGasTempK=e[11]:$.gpuMaxGasTempK=Math.max(300,$.gpuMaxGasTempK-40*n),e[13]>0&&($.gpuAvgCopperFireboxK=e[12]/e[13]),P.unmap();let r=new Float32Array(J.getMappedRange()),i=0,a=0;for(let e=0;e<fe;e+=1){let t=e*4;i=Math.max(i,r[t+2]),a=Math.max(a,r[t+3])}J.unmap(),$.gpuPeakHoopStressNorm=i,a>200&&($.gpuMaxBronzeBearingK=a)}catch{try{P.mapState===`mapped`&&P.unmap()}catch{}try{J.mapState===`mapped`&&J.unmap()}catch{}}finally{Be=!1}}return Ge=We(n),Ge}function Ye(){if(!Ue){Ue=!0;try{E.dispose()}catch{}for(let e of[j,M,N,P,Ie,V,H,U,Te,Ee,De,Oe,q,J])try{e.destroy()}catch{}}}return Object.freeze({schema:re,specs:W,lawAdapter:oe,materialBank:S,dynamicsSession:E,gate2Indices:C.indices,get particleCount(){return z},get coreParticleCount(){return k},get materialElementCount(){return de},getResidentParticlesBuffer:()=>V,getResidentMechBodiesBuffer:()=>Ie,getResidentCoreWorldParticlesBuffer:()=>E.getResidentWorldParticlesBuffer(),getResidentCoreLocalParticlesBuffer:()=>E.getResidentLocalParticlesBuffer(),getResidentCoreMaterialLutBuffer:()=>E.getResidentMaterialLutBuffer(),getResidentMaterialElementsBuffer:()=>ze===0?Ee:De,getTelemetry:()=>Ge,getStateParams:()=>({...$}),setRuntimeParams:Ke,shovelCoalBoost:qe,step:Je,dispose:Ye})}function Ee(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`chapelon-242a1-coal-steam-gpu@1`)?e.resolveModule(`chapelon-242a1-coal-steam-gpu@1`)?.descriptor||null:e.registerModule({method:{model:`chapelon-242a1-coal-steam-gpu`,version:1},kernel:{sourceModule:`src/runtime/steam/locomotive242A1Gpu.js`,entryPoint:`step_loco_open_system`,workgroupSize:64},parameterSchema:{regulatorFrac:{type:`number`,min:0,max:1,required:!1},hpCutoffFrac:{type:`number`,min:.15,max:.75,required:!1},lpCutoffFrac:{type:`number`,min:.2,max:.75,required:!1},coalStokerFrac:{type:`number`,min:0,max:1.5,required:!1}},stateLayout:{tensorId:`hybrid-world-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`wx`,`wy`,`wz`,`radius`,`vx`,`vy`,`vz`,`bodyId`,`tempK`,`meltFrac`,`damage`,`regime`]},scaleRangeM:[.001,30],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=Te(n,{particleCount:4096,materialElementCount:1024,...r});try{return t({method:{model:`chapelon-242a1-coal-steam-gpu`,version:1},summary:await e.step({substeps:2,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`chapelon-242a1-coal-steam-gpu`,version:1},summary:{schema:re,materialCount:le().length,gpuReady:!1}})}})}async function De(e){if(!e||typeof e.store!=`function`)return null;let r=le(),i=n({closureFamily:`eos`,closureId:`chapelon-242a1-coal-water-superheated-steam-closure`,material:`C,O2,CO2,H2O,Fe,Cu,Ni,Sn`,producer:{service:`ulg-runtime`,toolchain:`gate2-c-o2-co2+hybrid-wcsph-boiling-webgpu`,commit:null},validityDomain:{temperatureK:[275,2900]},units:{pressure:`bar`,power:`kW`,force:`kN`,temperature:`K`},properties:{schema:re,boilerPressureMaxBar:W.boilerPressureMaxBar,grateAreaM2:W.grateAreaM2,drivingWheelDiaM:W.drivingWheelDiaM,coalLhvJPerKg:W.coalLowerHeatingValueJPerKg},derivatives:!1,provenance:{source:`gate2-arrhenius-c-o2-co2+hybrid-wcsph+iapws-saturation`,notes:[`Executes live ULG Gate 2 C + O2 -> CO2 Arrhenius combustion, Stefan-Boltzmann & Fourier Copper firebox conduction, localized WCSPH H2O boiling, and Chapelon 3-cylinder compound Rankine work.`]}}),a=t({closureId:i.closureId,materials:r.map(e=>e.symbol)}),o=t({schema:re});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-chapelon-242a1`,backend:`webgpu`},validity:{temperatureK:[275,2900]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var Oe=Object.freeze([`Cr2O3_enamel`,`Fe3O4`,`Cu70Zn30`,`Cu`,`Fe97Ni3`,`Fe2O3_enamel`,`Firebrick`,`Ballast`,`CreosoteOak`,`TungstenFilament`]);function q(e,t,n,r){let i=1/Math.tan(e*.5),a=1/(n-r),o=new Float32Array(16);return o[0]=i/Math.max(.1,t),o[5]=i,o[10]=r*a,o[11]=-1,o[14]=r*n*a,o}function J(e,t,n=[0,1,0]){let r=e[0]-t[0],i=e[1]-t[1],a=e[2]-t[2],o=Math.hypot(r,i,a)||1;r/=o,i/=o,a/=o;let s=n[1]*a-n[2]*i,c=n[2]*r-n[0]*a,l=n[0]*i-n[1]*r;o=Math.hypot(s,c,l)||1,s/=o,c/=o,l/=o;let u=i*l-a*c,d=a*s-r*l,f=r*c-i*s,p=new Float32Array(16);return p[0]=s,p[1]=u,p[2]=r,p[3]=0,p[4]=c,p[5]=d,p[6]=i,p[7]=0,p[8]=l,p[9]=f,p[10]=a,p[11]=0,p[12]=-(s*e[0]+c*e[1]+l*e[2]),p[13]=-(u*e[0]+d*e[1]+f*e[2]),p[14]=-(r*e[0]+i*e[1]+a*e[2]),p[15]=1,p}function ke(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];n[r*4+0]=e[0]*i+e[4]*a+e[8]*o+e[12]*s,n[r*4+1]=e[1]*i+e[5]*a+e[9]*o+e[13]*s,n[r*4+2]=e[2]*i+e[6]*a+e[10]*o+e[14]*s,n[r*4+3]=e[3]*i+e[7]*a+e[11]*o+e[15]*s}return n}var Ae=Object.freeze([[-2.75,.975,1,1],[-.7,.975,1,1],[1.35,.975,1,1],[3.4,.975,1,1],[4.9,.485,.975/.485,0],[6.35,.485,.975/.485,0],[-4.35,.485,.975/.485,0],[-5.75,.555,.975/.555,0],[-7.55,.5,.975/.5,0],[-8.95,.5,.975/.5,0],[-11.15,.5,.975/.5,0],[-12.55,.5,.975/.5,0]]);function Y(e,t,n,r,i,a,o,s=0,c=!1){let l=r[0]-n[0],u=r[1]-n[1],d=r[2]-n[2],f=i[0]-n[0],p=i[1]-n[1],m=i[2]-n[2],h=u*m-d*p,g=d*f-l*m,_=l*p-u*f,v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v,c&&(h=-h,g=-g,_=-_);let y=e.length/8,b=[n,r,i,a];for(let t=0;t<4;t+=1)e.push(b[t][0],b[t][1],b[t][2],h,g,_,o,s);c?t.push(y,y+2,y+1,y,y+3,y+2):t.push(y,y+1,y+2,y,y+2,y+3)}function X(e,t,n,r,i,a,o,s,c,l=0){let u=n-a,d=n+a,f=r-o,p=r+o,m=i-s,h=i+s;Y(e,t,[u,f,h],[d,f,h],[d,p,h],[u,p,h],c,l),Y(e,t,[d,f,m],[u,f,m],[u,p,m],[d,p,m],c,l),Y(e,t,[u,p,h],[d,p,h],[d,p,m],[u,p,m],c,l),Y(e,t,[u,f,m],[d,f,m],[d,f,h],[u,f,h],c,l),Y(e,t,[d,f,h],[d,f,m],[d,p,m],[d,p,h],c,l),Y(e,t,[u,f,m],[u,f,h],[u,p,h],[u,p,m],c,l)}function Z(e,t,n,r,i,a,o,s,c,l,u,d,f=0,p=!0,m=!0){for(let h=0;h<c;h+=1){let g=l+h/c*(u-l),_=l+(h+1)/c*(u-l),v=Math.cos(g),y=Math.sin(g),b=Math.cos(_),x=Math.sin(_),S=[n,i+o*v,a+o*y],C=[n,i+o*b,a+o*x],w=[r,i+s*b,a+s*x],T=[r,i+s*v,a+s*y];Y(e,t,S,C,w,T,d,f,!1),p&&Y(e,t,[n,i,a],C,S,[n,i,a],d,f,!1),m&&Y(e,t,[r,i,a],T,w,[r,i,a],d,f,!1)}}function Q(e,t,n,r,i,a,o,s,c,l=0,u=!0){for(let d=0;d<s;d+=1){let f=d/s*Math.PI*2,p=(d+1)/s*Math.PI*2,m=Math.cos(f),h=Math.sin(f),g=Math.cos(p),_=Math.sin(p),v=[n+o*m,r+o*h,i],y=[n+o*g,r+o*_,i],b=[n+o*g,r+o*_,a],x=[n+o*m,r+o*h,a];Y(e,t,v,y,b,x,c,l,!1),u&&(Y(e,t,[n,r,i],y,v,[n,r,i],c,l,!1),Y(e,t,[n,r,a],x,b,[n,r,a],c,l,!1))}}function je(e,t,n,r,i,a,o,s,c,l,u=0,d=!0){for(let f=0;f<c;f+=1){let p=f/c*Math.PI*2,m=(f+1)/c*Math.PI*2,h=Math.cos(p),g=Math.sin(p),_=Math.cos(m),v=Math.sin(m),y=[n+o*h,r,a+o*g],b=[n+o*_,r,a+o*v],x=[n+s*_,i,a+s*v],S=[n+s*h,i,a+s*g];Y(e,t,y,b,x,S,l,u,!1),d&&Y(e,t,[n,i,a],S,x,[n,i,a],l,u,!1)}}function Me(e=.72){let t=[],n=[],r=Math.max(0,Math.min(1,Number(e)??.72)),i=r>.08,a=i?(.35+r*.72)*Math.PI:0,o=i?Math.PI*.5+a*.5:0,s=i?Math.PI*2.5-a*.5:Math.PI*2;X(t,n,-2.5,-.26,0,28,.22,2.65,7,0);for(let e of[-.7175,.7175])X(t,n,-2.5,.05,e,28,.065,.042,4,0);for(let e=-24;e<=24;e+=.75)X(t,n,e,-.02,0,.12,.055,1.32,24,0);X(t,n,.5,1.25,-.58,6.75,.34,.07,1,0),i?X(t,n,.5,1.25,.58,6.75,.14,.06,1,0):X(t,n,.5,1.25,.58,6.75,.34,.07,1,0),X(t,n,7.28,1.15,0,.14,.28,1.48,5,0);for(let e of[-.88,.88])Z(t,n,7.36,7.82,1.15,e,.11,.11,10,0,Math.PI*2,1,0,!1,!0),Z(t,n,7.8,7.86,1.15,e,.21,.21,12,0,Math.PI*2,4,0,!0,!0),Z(t,n,7.12,7.46,1.56,e,.16,.16,12,0,Math.PI*2,1,0,!0,!1),Z(t,n,7.44,7.49,1.56,e,.14,.14,12,0,Math.PI*2,9,1,!1,!0);X(t,n,.6,2.02,-1.28,6.4,.045,.28,1,0),i||X(t,n,.6,2.02,1.28,6.4,.045,.28,1,0),Z(t,n,-4.95,3.25,3.05,0,.99,.99,28,o,s,0,0,!0,!1),Z(t,n,-2.15,3.25,3.05,0,.94,.94,28,o,s,4,.1,!1,!1);for(let e of[-4.7,-3.45,-2.15,-.75,.65,2.05,3.18])Z(t,n,e-.04,e+.04,3.05,0,1.015,1.015,28,o,s,2,0,!1,!1);X(t,n,-3.55,2.32,-.98,1.42,.72,.06,0,0),i||(X(t,n,-3.55,2.32,.98,1.42,.72,.06,0,0),X(t,n,-2.14,2.32,0,.06,.72,.98,0,0)),X(t,n,-3.55,2.68,-.84,1.38,.98,.055,3,.72),X(t,n,-4.92,2.68,0,.055,.98,.84,3,.72),X(t,n,-3.55,3.58,-.15,1.38,.06,.68,3,.85);for(let e of[-.36,.24])X(t,n,-3.15,2.92,e,.68,.48,.05,3,.9);X(t,n,-3.58,1.66,0,1.34,.07,.82,6,.52),X(t,n,-2.62,2.42,-.05,.48,.08,.72,6,.78),Z(t,n,-2.18,-2.1,3.05,0,.93,.93,24,o,s,3,.55,!0,!0),Z(t,n,3.2,3.28,3.05,0,.93,.93,24,o,s,4,.15,!0,!0);for(let[e,r]of[[-.55,-.45],[-.55,0],[-.55,.45],[-.25,-.62],[-.25,-.22],[-.25,.22],[-.25,.62],[.05,-.65],[.05,-.25],[.05,.25],[.05,.65],[.35,-.52],[.35,-.15],[.35,.18],[.35,.52]]){let i=e>.2;Z(t,n,-2.12,3.24,3.05+e,r,i?.062:.042,i?.062:.042,8,0,Math.PI*2,i?2:4,i?.35:.22,!1,!1)}Z(t,n,3.25,6.18,3.05,0,.99,.99,28,o,s,1,0,!1,!0),Z(t,n,6.15,6.45,3.05,0,.94,.52,24,0,Math.PI*2,1,0,!1,!0),X(t,n,6.48,3.05,0,.04,.14,.38,2,0);for(let e of[4.08,4.46,4.84])je(t,n,e,3.85,4.38,0,.21,.23,14,1,0,!1),je(t,n,e,2.35,3.85,0,.11,.18,10,2,0,!1);je(t,n,4.46,4.32,4.42,0,.52,.55,18,2,0,!1),je(t,n,.35,3.92,4.42,0,.52,.44,18,0,0,!0),je(t,n,.35,4.38,4.46,0,.45,.45,18,2,0,!0),X(t,n,-.85,4.18,0,1.65,.24,.42,0,0);for(let e of[-.18,.18])je(t,n,-3.55,3.95,4.36,e,.075,.065,10,2,0,!0);X(t,n,4.85,3.15,-1.32,1.55,.92,.04,1,0),i?X(t,n,4.85,4.02,1.32,1.55,.06,.04,1,0):X(t,n,4.85,3.15,1.32,1.55,.92,.04,1,0),X(t,n,-5.62,4.26,0,.85,.07,1.48,1,0),X(t,n,-5.62,2.95,-1.36,.72,1.24,.06,0,0),X(t,n,-4.96,3.72,0,.06,.52,1.36,0,0),X(t,n,-5.62,1.72,0,.78,.07,1.4,1,0),i||X(t,n,-5.62,2.95,1.36,.72,1.24,.06,0,0),je(t,n,-5.55,4.05,4.2,0,.11,.08,10,9,.85,!0),Z(t,n,4.72,6.12,.975,-1.12,.44,.44,18,0,Math.PI*2,1,0,!0,!0),Z(t,n,4.72,6.12,.975,1.12,.44,.44,18,o,s,1,0,!0,!1),Z(t,n,4.78,6.02,1.54,-1.12,.22,.22,14,0,Math.PI*2,1,0,!0,!0),Z(t,n,4.78,6.02,1.54,1.12,.22,.22,14,o,s,2,0,!0,!1),Z(t,n,1.72,2.98,1.15,0,.36,.36,16,o,s,2,.15,!0,!1);for(let e of[-1,1]){let r=e*1.12,i=e*1.24;X(t,n,3.88,1.155,r,.84,.032,.055,4,0),X(t,n,3.88,.795,r,.84,.032,.055,4,0),X(t,n,2.86,1.76,e*1.12,.11,.28,.1,1,0),Q(t,n,2.86,1.48,e*1.12,i+e*.06,.055,10,2,0,!0),Q(t,n,3.55,1.88,e*1.08,i+e*.05,.052,10,1,0,!0)}for(let[e,r]of[[1,256],[-1,272]]){let i=e*1.12,a=e*1.24;Z(t,n,5.28,5.56,.975,i,.34,.34,14,0,Math.PI*2,4+r,0,!0,!0),Z(t,n,3.62,5.3,.975,i,.062,.062,8,0,Math.PI*2,4+r,0,!1,!1),X(t,n,3.62,.975,i,.2,.145,.095,2+r,0),Q(t,n,3.62,.975,i-e*.06,i+e*.11,.065,10,4+r,0,!0),X(t,n,3.62,.845,a,.036,.145,.026,4+r,0),Q(t,n,3.62,.715,a-.032,a+.032,.04,8,2+r,0,!0)}Z(t,n,2.22,2.48,1.15,0,.29,.29,12,0,Math.PI*2,290,0,!0,!0),Z(t,n,.95,2.24,1.15,0,.06,.06,8,0,Math.PI*2,292,0,!1,!1);for(let[e,r]of[[1,560],[-1,576]]){let i=e*1.12,a=e*1.24;Z(t,n,5.02,5.2,1.54,i,.165,.165,12,0,Math.PI*2,2+r,0,!0,!0),Z(t,n,5.6,5.78,1.54,i,.165,.165,12,0,Math.PI*2,2+r,0,!0,!0),Z(t,n,4.3,5.82,1.54,i,.042,.042,8,0,Math.PI*2,4+r,0,!0,!0),X(t,n,4.3,1.54,.5*(i+a),.055,.055,.09,4+r,0)}for(let e=0;e<Ae.length;e+=1){let[r,i,,a]=Ae[e],o=(2+e)*16;Q(t,n,r,i,-.78,.78,a?.13:.085,10,4+o,0,!1);for(let s of[-1,1]){let c=s*.72,l=a?.095:.075;if(Q(t,n,r,i,c-l,c+l,i,a?28:16,4+o,0,!1),Q(t,n,r,i,c-l*.92,c+l*.92,i*.98,a?24:14,4+o,0,!0),Q(t,n,r,i,c-l*.96,c+l*.96,i*.89,a?24:14,(a?5:1)+o,0,!0),a){Q(t,n,r,i,c-l*.99,c+l*.99,i*.78,22,1+o,0,!0);for(let e=0;e<6;e+=1){let a=e/6*Math.PI,u=Math.cos(a),d=Math.sin(a),f=i*.79,p=c+l*1.02*s,m=f*u,h=f*d,g=-.036*d,_=.036*u;Y(t,n,[r-m-g,i-h-_,p],[r+m-g,i+h-_,p],[r+m+g,i+h+_,p],[r-m+g,i-h+_,p],5+o,0,s<0)}}if(Q(t,n,r,i,c-l*1.16,c+l*1.16,i*.24,12,2+o,0,!0),a){let a=s>0?0:Math.PI*.5,u=.38;Q(t,n,r+u*Math.cos(a),i+u*Math.sin(a),c,c+s*(e===2?.54:.24),.095,10,4+o,0,!0),X(t,n,r-i*.54*Math.cos(a),i-i*.54*Math.sin(a),c+l*1.04*s,.3,.17,.035,5+o,0)}else X(t,n,r,i,c+l*1.02*s,i*.74,.048,.025,4+o,0),X(t,n,r,i,c+l*1.02*s,.048,i*.74,.025,4+o,0)}}for(let[e,r]of[[1,224],[-1,240]]){let i=e*.92;X(t,n,.325,.975,i,3.2,.064,.032,4+r,0);for(let e=0;e<4;e+=1){let a=Ae[e][0];X(t,n,a,.975,i,.13,.095,.044,2+r,0)}}let c=(e,r,i,a,o,s=2)=>{let c=e*16;X(t,n,.5,0,r,.52,i,a,o+c,0),X(t,n,0,0,r,.045,i*1.48,a*1.28,s+c,0),X(t,n,1,0,r,.045,i*1.48,a*1.28,s+c,0)};for(let[e,t]of[[1,!0],[-1,!1]]){let n=e*1.07,r=e*1.24,i=+!t;c(19+i,n,.072,.036,4,2),c(21+i,r,.046,.026,4,2),c(23+i,r,.032,.02,4,2),c(25+i,r,.068,.028,2,4),c(27+i,r+e*.035,.034,.02,4,2),c(29+i,r,.028,.018,4,2),c(31+i,r+e*.035,.036,.022,4,2),c(33+i,r+e*.055,.024,.016,2,1)}return X(t,n,-10.05,1.15,0,3.65,.24,1.38,1,0),X(t,n,-10.05,2.45,-1.32,3.55,1.12,.08,0,0),X(t,n,-13.52,2.45,0,.08,1.12,1.32,0,0),X(t,n,-6.58,2.35,0,.08,1.02,1.32,0,0),i?X(t,n,-10.05,1.88,1.32,3.55,.56,.08,0,0):X(t,n,-10.05,2.45,1.32,3.55,1.12,.08,0,0),X(t,n,-8.55,3.15,0,1.85,.55,1.12,1,0),Z(t,n,-7.25,-4.85,1.85,0,.16,.16,10,0,Math.PI*2,4,0,!1,!1),X(t,n,-11.95,3.52,0,1.55,.08,1.28,0,0),je(t,n,-12.45,3.56,3.82,0,.36,.36,14,2,0,!0),X(t,n,-13.72,1.15,0,.12,.26,1.42,5,0),{vertices:new Float32Array(t),indices:new Uint32Array(n),indexCount:n.length}}var Ne=`
struct LocoRenderUniforms {
  view_proj: mat4x4<f32>,
  cam_pos_time: vec4<f32>,      // xyz = cam pos, w = time_s
  cam_right_scale: vec4<f32>,   // xyz = camera right, w = particle_scale
  cam_up_light: vec4<f32>,      // xyz = camera up, w = paper_light_mode (0/1)
  kinematics: vec4<f32>,        // x = wheel_angle_rad, y = distance_m, z = train_speed_ms, w = firebox_temp_k
  lighting: vec4<f32>,          // x = main_lights (1=Day, 0=Night Run), y = boiler_bar, z = elem_density_scale, w = water_level
  valve_ctrl: vec4<f32>,        // x = cutoff_frac [-0.75..0.75], y = regulator_frac, z = 0, w = 0
  // 10 ULG Gate 1-2 derived engineering PBR materials (2 vec4/tag: [albedo_lin.rgb, rough], [f0.rgb, metal])!
  mat_pbr: array<vec4<f32>, 20>,
};
`,Pe=`
${h}
${Ne}
@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex fn vs_backdrop(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.9999, 1.0);
  out.uv = p[vid] * 0.5 + vec2<f32>(0.5);
  return out;
}
@fragment fn fs_backdrop(in: VsOut) -> @location(0) vec4<f32> {
  let y = clamp(in.uv.y, 0.0, 1.0);
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0);
  let dark_bot = ulg_srgb_to_linear(vec3<f32>(0.032, 0.048, 0.075));
  let dark_top = ulg_srgb_to_linear(vec3<f32>(0.085, 0.135, 0.215));
  let paper_bot = ulg_srgb_to_linear(vec3<f32>(0.85, 0.83, 0.78));
  let paper_top = ulg_srgb_to_linear(vec3<f32>(0.95, 0.94, 0.90));
  let day_col = mix(mix(dark_bot, dark_top, smoothstep(0.05, 0.95, y)), mix(paper_bot, paper_top, smoothstep(0.05, 0.95, y)), paper);
  let night_col = vec3<f32>(0.0014, 0.0022, 0.0052) * (0.55 + 0.45 * y);
  return vec4<f32>(mix(night_col, day_col, main_l), 1.0);
}
`,Fe=`
${h}
${Ne}
@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
// Live GPU Rigid-Body Pose Buffer populated directly by the 6-Chamber Steam P-V + XPBD Multi-Body Physics Solver!
// ZERO scripted animations & ZERO kinematic trig equations in the vertex shader!
@group(0) @binding(1) var<storage, read> mech_bodies: array<vec4<f32>>;

struct VsIn { @location(0) pos: vec3<f32>, @location(1) nrm: vec3<f32>, @location(2) tag_heat: vec2<f32> };
struct VsOut { @builtin(position) clip_pos: vec4<f32>, @location(0) world_pos: vec3<f32>, @location(1) world_nrm: vec3<f32>, @location(2) tag_heat: vec2<f32> };

fn map_pin_to_pin(p_local: vec3<f32>, n_local: vec3<f32>, a: vec2<f32>, b: vec2<f32>) -> array<vec3<f32>, 2> {
  let d = b - a;
  let len = max(1e-4, length(d));
  let ux = d / len;
  let uy = vec2<f32>(-ux.y, ux.x);
  let p2 = a + ux * (p_local.x * len) + uy * p_local.y;
  let n2 = vec2<f32>(n_local.x * ux.x + n_local.y * uy.x, n_local.x * ux.y + n_local.y * uy.y);
  return array<vec3<f32>, 2>(vec3<f32>(p2.x, p2.y, p_local.z), vec3<f32>(n2.x, n2.y, n_local.z));
}

@vertex fn vs_loco(in: VsIn) -> VsOut {
  let raw_tag = i32(round(in.tag_heat.x));
  let part_id = raw_tag / 16;
  let tag = raw_tag - part_id * 16;

  var pos = in.pos;
  var nrm = normalize(in.nrm);

  if (part_id == 1) {
    // Oak crossties scrolling by live physics-integrated train displacement
    pos.x = pos.x - mech_bodies[1].x;
  } else if (part_id >= 2 && part_id <= 13) {
    // All 12 wheelsets rotated strictly from Newton-Euler wheel rigid-body pose [ax, ay, cos_a, sin_a]
    let m = mech_bodies[u32(part_id)];
    let dx = pos.x - m.x;
    let dy = pos.y - m.y;
    pos.x = m.x + dx * m.z - dy * m.w;
    pos.y = m.y + dx * m.w + dy * m.z;
    let nx = nrm.x * m.z - nrm.y * m.w;
    let ny = nrm.x * m.w + nrm.y * m.z;
    nrm = vec3<f32>(nx, ny, nrm.z);
  } else if ((part_id >= 14 && part_id <= 18) || (part_id >= 35 && part_id <= 36)) {
    // XPBD-solved Side Coupling Rods (14/15), LP/HP Pistons & Crossheads (16..18), and Willoteaux Piston Valves (35/36)!
    let m = mech_bodies[u32(part_id)];
    pos.x = pos.x + m.x;
    pos.y = pos.y + m.y;
  } else if (part_id >= 19 && part_id <= 34) {
    // XPBD-solved Articulated 2-Pin Rigid Bars: Main Rods, Eccentric Cranks/Rods, Expansion Links, Radius Bars, Union/Combination/Lifting Links!
    let m = mech_bodies[u32(part_id)];
    let mapped = map_pin_to_pin(pos, nrm, m.xy, m.zw);
    pos = mapped[0];
    nrm = mapped[1];
  }

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(pos, 1.0);
  out.world_pos = pos;
  out.world_nrm = normalize(nrm);
  out.tag_heat = vec2<f32>(f32(tag), in.tag_heat.y);
  return out;
}

@fragment fn fs_loco(in: VsOut) -> @location(0) vec4<f32> {
  let N = normalize(in.world_nrm);
  let V = normalize(u.cam_pos_time.xyz - in.world_pos);
  let N_eff = select(-N, N, dot(N, V) >= 0.0);
  let tag = i32(round(in.tag_heat.x));
  let heat_mask = clamp(in.tag_heat.y, 0.0, 1.0);
  let fire_k = u.kinematics.w;
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);

  // Strictly consume ULG Gate 1-2 derived PBR palette (u.mat_pbr[tag*2 .. tag*2+1]) — ZERO hardcoded material colors!
  let m_idx = min(9u, u32(max(0, tag)));
  let p_alb = u.mat_pbr[m_idx * 2u];
  let p_f0  = u.mat_pbr[m_idx * 2u + 1u];
  var albedo = p_alb.xyz;
  var roughness = clamp(p_alb.w, 0.08, 0.96);
  var f0 = p_f0.xyz;
  var metallic = clamp(p_f0.w, 0.0, 0.98);
  var emission = vec3<f32>(0.0);

  if (tag == 0) {
    // SNCF Vert Châtillon Cr2O3 Enamel with twin ULG Cartridge Brass (Cu70Zn30, tag 2) coachlines on tender/cab!
    let is_tender_cab = select(0.0, 1.0, in.world_pos.x < -4.92);
    let band1 = 1.0 - smoothstep(0.022, 0.045, abs(in.world_pos.y - 2.38));
    let band2 = 1.0 - smoothstep(0.022, 0.045, abs(in.world_pos.y - 1.56));
    let coachline = is_tender_cab * max(band1, band2);
    let brass_alb = u.mat_pbr[4].xyz;
    let brass_f0 = u.mat_pbr[5].xyz;
    albedo = mix(albedo, brass_alb, coachline * 0.85);
    f0 = mix(f0, brass_f0, coachline * 0.85);
    metallic = mix(metallic, u.mat_pbr[5].w, coachline * 0.85);
  } else if (tag == 3) {
    // Gate 1-2 OFHC Copper (Cu) Inner Firebox, Crown Sheet & Twin Nicholson Thermic Syphons + Planck thermal emission!
    let cu_t = 380.0 + heat_mask * max(0.0, fire_k - 420.0) * 0.68;
    emission = ulg_thermal_emission_lin(cu_t, 0.0) * 1.15;
  } else if (tag == 4) {
    // Gate 1-2 Chapelon Nickel-Steel (Fe97Ni3) Boiler Shell, Firetubes, Machined Rods & Rails!
    if (heat_mask > 0.05) {
      let tube_t = 350.0 + heat_mask * max(0.0, fire_k - 450.0) * 0.48;
      emission = ulg_thermal_emission_lin(tube_t, 0.0) * 0.65;
    }
  } else if (tag == 6) {
    // Glowing Aluminosilicate Firebox Grate & Firebrick Arch (Planck blackbody glow directly from live coal fireboxTempK!)
    emission = ulg_thermal_emission_lin(fire_k * (0.58 + 0.30 * heat_mask), 0.0) * 1.05;
  } else if (tag == 7) {
    // Crushed Granite/Quartzite Track Ballast micro-grain variation
    let grain = abs(sin(in.world_pos.x * 14.0) * sin(in.world_pos.z * 16.0));
    albedo = albedo * (0.78 + 0.26 * grain);
  } else if (tag == 9) {
    // Incandescent Tungsten (W) Headlamp Filament & Cab Brass Lamp via canonical Planck blackbody emission!
    emission = ulg_thermal_emission_lin(2650.0, 0.0) * mix(1.65, 0.90, main_l);
  }

  let hall_scale = mix(0.018, 1.0, main_l);
  let sky_zen = mix(vec3<f32>(0.26, 0.34, 0.44), vec3<f32>(0.92, 0.90, 0.86), light_mode) * hall_scale;
  let sky_hor = mix(vec3<f32>(0.14, 0.18, 0.25), vec3<f32>(0.78, 0.76, 0.72), light_mode) * hall_scale;
  let ground = mix(vec3<f32>(0.05, 0.055, 0.065), vec3<f32>(0.42, 0.40, 0.37), light_mode) * hall_scale;

  let L1 = normalize(vec3<f32>(0.48, 0.76, 0.52));
  let L2 = normalize(vec3<f32>(-0.62, 0.38, -0.58));
  let rad1 = mix(vec3<f32>(2.4, 2.32, 2.18), vec3<f32>(2.1, 2.05, 1.98), light_mode) * hall_scale;
  let rad2 = mix(vec3<f32>(0.68, 0.92, 1.28), vec3<f32>(0.65, 0.72, 0.85), light_mode) * hall_scale;

  var col = ulg_pbr_env_hemi(N_eff, V, albedo, f0, metallic, roughness, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N_eff, V, L1, albedo, f0, metallic, roughness, rad1);
  col = col + ulg_pbr_direct(N_eff, V, L2, albedo, f0, metallic, roughness, rad2);

  // Live Coal Firebox Radiance illuminating the Copper firebox, boiler interior, cab, wheels & ballast!
  let rad_boost = mix(2.35, 1.0, main_l);
  let fire_amp = smoothstep(550.0, 1750.0, fire_k) * rad_boost;
  let to_fire = vec3<f32>(-3.55, 2.25, 0.0) - in.world_pos;
  let d_f = max(0.55, length(to_fire));
  let fire_tint = vec3<f32>(2.25, 0.82, 0.20);
  col = col + ulg_pbr_direct(N_eff, V, to_fire / d_f, albedo, f0, metallic, roughness, fire_tint * (fire_amp * 2.8 / (1.0 + d_f * d_f * 0.16)));

  // Twin Warm Golden SNCF Forward Headlamp Cones illuminating the steel rails & sleepers ahead (x > +7.2 m)!
  let ahead_x = in.world_pos.x - 7.35;
  if (ahead_x > -0.2) {
    let to_lamp = vec3<f32>(7.45, 1.56, 0.0) - in.world_pos;
    let d_l = max(0.5, length(to_lamp));
    let beam_cone = smoothstep(0.45, 0.95, dot(normalize(vec3<f32>(1.0, -0.14, 0.0)), normalize(-to_lamp)));
    let lamp_tint = vec3<f32>(2.4, 1.85, 0.95) * beam_cone * mix(2.6, 0.45, main_l);
    col = col + ulg_pbr_direct(N_eff, V, to_lamp / d_l, albedo, f0, metallic, roughness, lamp_tint / (1.0 + d_l * d_l * 0.045));
  }

  col = col + emission * mix(1.35, 1.0, main_l);
  return vec4<f32>(col, 1.0);
}
`,Ie=`
${h}
${Ne}

struct LocoParticle {
  pos_t: vec4<f32>,
  vel_sp: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> parts: array<LocoParticle>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_lpart(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let pt = parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let sp = i32(round(pt.vel_sp.w));
  let temp_k = pt.pos_t.w;
  let life = pt.state.x;
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let dens = clamp(u.cam_right_scale.w, 0.35, 1.25);

  var rad = 0.09;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 1.0;

  if (sp == 0 || sp == 2 || pt.pos_t.y < -10.0) {
    alpha = 0.0;
  } else if (sp == 1) {
    // Exterior Triple Kylchap Chimney Dark Coal CO2 Smoke Plume (strictly driven by GPU C+O2->CO2 flux!)
    let emit_s = clamp(pt.state.z, 0.0, 1.4);
    if (emit_s > 0.03 && pt.pos_t.y > 4.20) {
      let age_h = clamp((pt.pos_t.y - 4.2) / 6.5, 0.0, 1.0);
      rad = 0.30 + age_h * 0.66;
      let smoke_c = mix(vec3<f32>(0.10, 0.11, 0.13), vec3<f32>(0.24, 0.25, 0.28), paper);
      let ember = vec3<f32>(0.55, 0.18, 0.04) * (1.0 - age_h) * (1.0 - main_l);
      col = smoke_c + ember;
      alpha = (0.20 * min(1.0, emit_s) * (1.0 - age_h * 0.55)) * dens;
      style = 1.0;
    }
  } else if (sp == 3) {
    // Cutaway HP/LP Cylinders -> Billowing White 6-Beat Kylchap Steam Plume!
    let emit_st = clamp(pt.state.z, 0.0, 1.5);
    let in_plume = pt.pos_t.y > 4.18;
    let p_vis = clamp(u.lighting.y / 14.0, 0.0, 1.2) * min(1.0, emit_st);
    if (p_vis > 0.02) {
      if (in_plume) {
        let age_h = clamp((pt.pos_t.y - 4.18) / 7.5, 0.0, 1.0);
        rad = 0.32 + age_h * 0.78;
        let day_st = mix(vec3<f32>(0.90, 0.95, 1.02), vec3<f32>(0.54, 0.62, 0.70), paper);
        let night_st = vec3<f32>(0.45, 0.52, 0.65) + vec3<f32>(0.85, 0.36, 0.10) * (1.0 - age_h);
        col = mix(night_st, day_st, main_l);
        alpha = 0.22 * p_vis * (1.0 - age_h * 0.52) * dens;
      } else {
        rad = 0.12;
        let sup_t = smoothstep(480.0, 670.0, temp_k);
        col = mix(vec3<f32>(0.72, 0.90, 1.08), vec3<f32>(1.15, 1.05, 1.45), sup_t);
        alpha = 0.24 * p_vis * dens;
      }
      style = 1.0;
    }
  } else {
    // Wheel-Rail Adhesion Slip & Westinghouse Brake Sparks!
    if (life > 0.02) {
      rad = 0.055;
      col = vec3<f32>(2.85, 1.05, 0.18);
      alpha = clamp(life * 1.45, 0.0, 0.85);
      style = 1.0;
    }
  }

  let world_pos = pt.pos_t.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  out.style = style;
  return out;
}

@fragment fn fs_lpart(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  var col = in.color_hdr.rgb;
  var a = in.color_hdr.a;
  if (in.style > 0.5) {
    let g = exp(-r2 * 2.9) * (1.0 - r2);
    a = a * g;
  } else {
    let nz = sqrt(max(0.0, 1.0 - r2));
    let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
    let diff = max(0.32, dot(n, normalize(vec3<f32>(0.45, 0.72, 0.55))));
    col = col * diff;
    a = a * (1.0 - smoothstep(0.68, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`,$=`
${h}
${Ne}

struct CoreWorldPart {
  pos_r: vec4<f32>,   // xyz = world pos, w = radius
  vel_b: vec4<f32>,   // xyz = vel, w = body_id
  thermo: vec4<f32>,  // x = temp_k, y = melt_frac, z = damage, w = regime (0=rigid, 1=sph_liq, 2=solid, 3=vapor)
};

struct CoreLocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,   // x = body_id, y = mass, z = mat_id (0=C, 1=O2, 2=CO2, 3=Cu, 4=Fe, 5=H2O), w = rest_vol
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<CoreWorldPart>;
@group(0) @binding(2) var<storage, read> local_parts: array<CoreLocalPart>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_core_dyn(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let wp = world_parts[iid];
  let lp = local_parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let mat_id = u32(round(lp.pmeta.z));
  let reg = u32(round(wp.thermo.w));
  let temp_k = wp.thermo.x;
  let melt_f = wp.thermo.y;
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;

  var rad = max(0.06, wp.pos_r.w * 1.18);
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 0.0;

  // Cull parked dormant open-system reserve slots cleanly!
  let parked_gas = (mat_id == 2u && wp.pos_r.x > 3.08 && temp_k < 330.0);
  let parked_res = (mat_id == 5u && reg == 3u && wp.pos_r.y > 3.74 && wp.pos_r.x > 2.75 && length(wp.vel_b.xyz) < 0.02);

  if (!parked_gas && !parked_res) {
    if (mat_id == 0u) {
      // Real Solid Carbon Coal Chunks (C): anthracite black -> Planck cherry red -> incandescent orange-white!
      rad = wp.pos_r.w * 1.28;
      let coal_base = vec3<f32>(0.035, 0.035, 0.042);
      let planck = ulg_thermal_emission_lin(temp_k + 80.0, 0.0) * 2.8;
      col = coal_base + planck;
      alpha = 0.94;
      style = 0.0;
    } else if (mat_id == 1u) {
      // Real Ambient O2 Air Draft entering through Hulson Grate!
      rad = wp.pos_r.w * 0.85;
      col = mix(vec3<f32>(0.24, 0.68, 1.05), vec3<f32>(0.18, 0.45, 0.72), paper);
      alpha = 0.16;
      style = 1.0;
    } else if (mat_id == 2u) {
      // Real Exothermic CO2 Combustion Flames & Firetube Flue Gas produced by Gate 2 C + O2 -> CO2!
      rad = wp.pos_r.w * 1.48;
      let planck = ulg_thermal_emission_lin(temp_k + 120.0, 0.0) * 2.5;
      let soot = vec3<f32>(0.42, 0.12, 0.02) * smoothstep(520.0, 1200.0, temp_k);
      col = planck + soot;
      alpha = 0.34 * smoothstep(340.0, 820.0, temp_k);
      style = 1.0;
    } else if (mat_id == 3u) {
      // Static Gate 1-2 Copper Crown Sheet & Nicholson Thermic Syphons (glows incandescent if overheated!)
      rad = wp.pos_r.w * 1.02;
      let cu_planck = ulg_thermal_emission_lin(temp_k, 0.0) * 2.4;
      col = u.mat_pbr[7].rgb * mix(0.45, 1.0, main_l) + cu_planck;
      alpha = 0.62;
      style = 0.0;
    } else if (mat_id == 4u) {
      // Static Gate 1-2 Nickel-Steel 5.37 m Firetubes & Immersion Risers!
      rad = wp.pos_r.w * 0.96;
      let fe_planck = ulg_thermal_emission_lin(temp_k, 0.0) * 1.8;
      col = u.mat_pbr[9].rgb * mix(0.42, 0.92, main_l) + fe_planck;
      alpha = 0.50;
      style = 0.0;
    } else if (mat_id == 5u) {
      // Real WCSPH Liquid Boiler H2O & Rising Boiled Steam Vapor!
      if (reg == 3u) {
        // Real boiled H2O steam vapor bubbles ascending into the Steam Dome!
        rad = wp.pos_r.w * 1.42;
        let st_c = mix(vec3<f32>(0.85, 0.96, 1.15), vec3<f32>(0.58, 0.72, 0.85), paper);
        col = mix(st_c * 0.75, st_c * 1.15, main_l);
        alpha = 0.52;
        style = 1.0;
      } else {
        // Real churning WCSPH liquid water (deep cerulean -> bright aerated cyan near boiling T_sat!)
        rad = wp.pos_r.w * 1.15;
        let boil_frac = clamp(melt_f - 1.0, 0.0, 1.0);
        let w_col = mix(vec3<f32>(0.06, 0.44, 0.94), vec3<f32>(0.48, 0.94, 1.25), boil_frac);
        col = mix(w_col * 0.95, mix(w_col, w_col * 0.75, paper), main_l);
        alpha = 0.44;
        style = 0.0;
      }
    }
  }

  let world_pos = wp.pos_r.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  out.style = style;
  return out;
}

@fragment fn fs_core_dyn(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  var col = in.color_hdr.rgb;
  var a = in.color_hdr.a;
  if (in.style > 0.5) {
    let g = exp(-r2 * 2.8) * (1.0 - r2);
    a = a * g;
  } else {
    let nz = sqrt(max(0.0, 1.0 - r2));
    let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
    let diff = max(0.32, dot(n, normalize(vec3<f32>(0.42, 0.74, 0.52))));
    let spec = pow(max(0.0, dot(n, normalize(vec3<f32>(0.35, 0.65, 0.68)))), 22.0) * 0.35;
    col = col * diff + vec3<f32>(spec);
    a = a * (1.0 - smoothstep(0.68, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`,Le=`
${h}
${Ne}

struct LocoMatElement {
  pos_rad: vec4<f32>,
  nrm_thk: vec4<f32>,
  state: vec4<f32>,   // x = temp_k, y = stress_norm, z = heat_flux, w = damage
  info: vec4<f32>,    // x = mat_id, y = role
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> elems: array<LocoMatElement>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_lmat(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let e = elems[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let temp_k = e.state.x;
  let stress_n = clamp(e.state.y, 0.0, 2.0);
  let dens = clamp(u.lighting.z, 0.20, 1.0);
  let hi_t = smoothstep(520.0, 1050.0, temp_k);
  let hi_s = smoothstep(0.45, 1.05, stress_n);

  let cool_c = vec3<f32>(0.12, 0.62, 0.95);
  let hot_c = vec3<f32>(2.25, 0.72, 0.14);
  let col = mix(cool_c, hot_c, max(hi_t, hi_s));
  let alpha = (0.04 + 0.16 * max(hi_t, hi_s)) * dens;
  let rad = max(0.055, e.pos_rad.w * 0.95);

  let world_pos = e.pos_rad.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_lmat(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  let g = exp(-r2 * 3.6);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`,Re=`
${h}
@group(0) @binding(0) var hdr_tex: texture_2d<f32>;
@group(0) @binding(1) var hdr_samp: sampler;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex fn vs_tonemap(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.0, 1.0);
  out.uv = vec2<f32>(p[vid].x * 0.5 + 0.5, 0.5 - p[vid].y * 0.5);
  return out;
}
@fragment fn fs_tonemap(in: VsOut) -> @location(0) vec4<f32> {
  let hdr = textureSample(hdr_tex, hdr_samp, in.uv).rgb;
  let mapped = ulg_aces_filmic(hdr * 1.08);
  return vec4<f32>(ulg_linear_to_srgb(mapped), 1.0);
}
`;function ze(e,t){let n=t.getContext(`webgpu`);if(!n)throw Error(`WebGPU canvas context unavailable for ULG SNCF 242 A 1 renderer`);let{format:r}=v(n,e,{preferCopySrc:!0}),i=`rgba16float`,a=`depth24plus`,o=x(Oe),s=e.createBuffer({label:`loco-render-uniforms`,size:480,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),c=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}}]}),l=e.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:s}}]}),u=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),d=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),f=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`float`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`filtering`}}]}),p=e.createSampler({magFilter:`linear`,minFilter:`linear`}),m=e.createShaderModule({code:Pe}),h=e.createRenderPipeline({label:`loco-backdrop`,layout:e.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:m,entryPoint:`vs_backdrop`},fragment:{module:m,entryPoint:`fs_backdrop`,targets:[{format:i}]},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`always`}}),g=e.createShaderModule({code:Fe}),_=e.createRenderPipeline({label:`loco-pbr`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),vertex:{module:g,entryPoint:`vs_loco`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}]},fragment:{module:g,entryPoint:`fs_loco`,targets:[{format:i}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:a,depthWriteEnabled:!0,depthCompare:`less`}}),y=e.createShaderModule({code:Ie}),b=e.createRenderPipeline({label:`loco-particles`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),vertex:{module:y,entryPoint:`vs_lpart`},fragment:{module:y,entryPoint:`fs_lpart`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),S=e.createShaderModule({code:$}),C=e.createRenderPipeline({label:`loco-core-dynamics-sph`,layout:e.createPipelineLayout({bindGroupLayouts:[d]}),vertex:{module:S,entryPoint:`vs_core_dyn`},fragment:{module:S,entryPoint:`fs_core_dyn`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),w=e.createShaderModule({code:Le}),T=e.createRenderPipeline({label:`loco-mat-overlay`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),vertex:{module:w,entryPoint:`vs_lmat`},fragment:{module:w,entryPoint:`fs_lmat`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less-equal`}}),E=e.createShaderModule({code:Re}),D=e.createRenderPipeline({label:`loco-tonemap`,layout:e.createPipelineLayout({bindGroupLayouts:[f]}),vertex:{module:E,entryPoint:`vs_tonemap`},fragment:{module:E,entryPoint:`fs_tonemap`,targets:[{format:r}]}}),O=null,k=null,A=null,j=null,M=null,N=0,P=0,F=null,I=null,ee=0,L=``,te=new WeakMap,R=new WeakMap,z=new WeakMap,B=new WeakMap;function ne(t,n){if(!(t===N&&n===P&&O&&A)){N=t,P=n;try{O?.destroy()}catch{}try{A?.destroy()}catch{}O=e.createTexture({label:`loco-hdr`,size:[t,n],format:i,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),k=O.createView(),A=e.createTexture({label:`loco-depth`,size:[t,n],format:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),j=A.createView(),M=e.createBindGroup({layout:f,entries:[{binding:0,resource:k},{binding:1,resource:p}]})}}function re(t){let n=String(Math.round(t*20));if(n===L&&F&&I)return;L=n;let r=Me(t);try{F?.destroy()}catch{}try{I?.destroy()}catch{}F=e.createBuffer({label:`loco-vbo`,size:Math.max(32,r.vertices.byteLength),usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),I=e.createBuffer({label:`loco-ibo`,size:Math.max(16,r.indices.byteLength),usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(F,0,r.vertices),e.queue.writeBuffer(I,0,r.indices),ee=r.indexCount}function V({session:r,camera:i,cutawayFrac:a=.72,showMaterialOverlay:c=!1,lightMode:f=!1,mainLights:p=!0,timeS:m=0}){if(!r)return;let g=Math.max(64,t.width|0),v=Math.max(64,t.height|0);ne(g,v),re(a);let y=r.getTelemetry(),x=[i.target[0]+i.distance*Math.cos(i.pitch)*Math.sin(i.yaw),i.target[1]+i.distance*Math.sin(i.pitch),i.target[2]+i.distance*Math.cos(i.pitch)*Math.cos(i.yaw)],S=J(x,i.target,[0,1,0]),w=ke(q(40*Math.PI/180,g/v,.15,240),S),E=[S[0],S[4],S[8]],O=[S[1],S[5],S[9]],A=Math.max(.35,Math.min(1.15,Math.sqrt(12288/Math.max(4096,r.particleCount)))),N=Math.max(.22,Math.min(1,Math.sqrt(2048/Math.max(1024,r.materialElementCount)))),P=new Float32Array(120);P.set(w,0),P.set([x[0],x[1],x[2],m],16),P.set([E[0],E[1],E[2],A],20),P.set([O[0],O[1],O[2],+!!f],24),P.set([y.wheelAngleRad,y.distanceKm*1e3,y.speedMs,y.fireboxTempK],28),P.set([+!!p,y.boilerPressureGaugeBar,N,y.boilerWaterLevelFrac],32),P.set([Number(y.cutoffFrac??.35),Number(y.regulatorFrac??.72),0,0],36),P.set(o,40),e.queue.writeBuffer(s,0,P);let L=r.getResidentMechBodiesBuffer(),V=te.get(L);V||(V=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:L}}]}),te.set(L,V));let H=r.getResidentParticlesBuffer(),U=R.get(H);U||(U=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:H}}]}),R.set(H,U));let ie=null,W=r.getResidentCoreWorldParticlesBuffer?.(),ae=r.getResidentCoreLocalParticlesBuffer?.();W&&ae&&r.coreParticleCount>0&&(ie=z.get(W),ie||(ie=e.createBindGroup({layout:d,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:W}},{binding:2,resource:{buffer:ae}}]}),z.set(W,ie)));let G=null;if(c){let t=r.getResidentMaterialElementsBuffer();G=B.get(t),G||(G=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:t}}]}),B.set(t,G))}let oe=e.createCommandEncoder({label:`loco-242a1-render`}),K=oe.beginRenderPass({colorAttachments:[{view:k,loadOp:`clear`,storeOp:`store`,clearValue:{r:.02,g:.04,b:.07,a:1}}],depthStencilAttachment:{view:j,depthLoadOp:`clear`,depthStoreOp:`store`,depthClearValue:1}});K.setPipeline(h),K.setBindGroup(0,l),K.draw(3),F&&I&&ee>0&&(K.setPipeline(_),K.setBindGroup(0,V),K.setVertexBuffer(0,F),K.setIndexBuffer(I,`uint32`),K.drawIndexed(ee)),ie&&r.coreParticleCount>0&&(K.setPipeline(C),K.setBindGroup(0,ie),K.draw(6,r.coreParticleCount)),K.setPipeline(b),K.setBindGroup(0,U),K.draw(6,r.particleCount),c&&G&&(K.setPipeline(T),K.setBindGroup(0,G),K.draw(6,r.materialElementCount)),K.end();let se=n.getCurrentTexture().createView(),ce=oe.beginRenderPass({colorAttachments:[{view:se,loadOp:`clear`,storeOp:`store`,clearValue:{r:0,g:0,b:0,a:1}}]});ce.setPipeline(D),ce.setBindGroup(0,M),ce.draw(3),ce.end(),e.queue.submit([oe.finish()])}function H(){for(let e of[s,O,A,F,I])try{e?.destroy()}catch{}}return Object.freeze({render:V,dispose:H})}var Be=Object.freeze([{id:`chapelon-rapide-130`,name:`Paris–Lyon Rapide (130 km/h · 650 t)`,tag:`20 BAR · EXPRESS`,summary:`Classic 1948 SNCF express cruise: 20 bar boiler steaming at 400 °C Houlet superheat, balanced HP 42% / LP 52% Walschaerts cut-offs hauling a 650 t passenger train effortlessly at 130 km/h (~3,800 ihp).`,regulatorFrac:.78,hpCutoffFrac:.42,lpCutoffFrac:.52,coalStokerFrac:.8,damperFrac:.88,injectorFrac:.46,brakeFrac:0,trackGradePermille:0,trainConsistTonnes:650,wetRails:!1,sandingEnabled:!1,startingValveOpen:!1,initialBoilerBar:19.8,initialFireboxTempK:1580,initialSpeedKmh:118,initialWaterLevelFrac:.74,cutawayFrac:.72},{id:`blaisy-bas-climb`,name:`Blaisy-Bas 8‰ Climb (1,000 t · 5,500 ihp)`,tag:`MAX POWER · 8‰`,summary:`The historic Dijon–Blaisy-Bas 8‰ mountain trial! Mechanical stoker roaring, Kylchap triple blastpipe pulling fierce O₂ draft through the 5.0 m² coal bed, pushing the 3-cylinder compound past 5,000+ ihp up the grade!`,regulatorFrac:1,hpCutoffFrac:.58,lpCutoffFrac:.64,coalStokerFrac:1.25,damperFrac:1,injectorFrac:.68,brakeFrac:0,trackGradePermille:8,trainConsistTonnes:1e3,wetRails:!1,sandingEnabled:!0,startingValveOpen:!1,initialBoilerBar:20,initialFireboxTempK:1740,initialSpeedKmh:96,initialWaterLevelFrac:.7,cutawayFrac:.72},{id:`cold-fireup-depart`,name:`Depot Coal Fire-Up & Standing Start`,tag:`COAL → STEAM`,summary:`Start from warm coals at 0 km/h with low 4 bar steam pressure! Stoker feeds coal, Copper firebox heats the water past saturation, pressure climbs toward 20 bar, then open Regulator + Starting Valve to pull away smoothly.`,regulatorFrac:.35,hpCutoffFrac:.68,lpCutoffFrac:.7,coalStokerFrac:1.1,damperFrac:1,injectorFrac:.15,brakeFrac:0,trackGradePermille:0,trainConsistTonnes:550,wetRails:!1,sandingEnabled:!1,startingValveOpen:!0,initialBoilerBar:5.5,initialFireboxTempK:1120,initialSpeedKmh:0,initialWaterLevelFrac:.78,cutawayFrac:.78},{id:`wet-rail-wheelslip`,name:`Wet-Rail Adhesion Limit & 158 km/h Sprint`,tag:`SLIP · SPARKS`,summary:`Slick rainy French rails (μ = 0.115) under full Regulator & 70% cut-off: tractive effort exceeds 84 t adhesive limit, making the 1.95 m driving wheels slip with bright orange rail sparks! Enable Sanding or ease Regulator to grip.`,regulatorFrac:1,hpCutoffFrac:.7,lpCutoffFrac:.72,coalStokerFrac:.95,damperFrac:.92,injectorFrac:.45,brakeFrac:0,trackGradePermille:2,trainConsistTonnes:750,wetRails:!0,sandingEnabled:!1,startingValveOpen:!0,initialBoilerBar:19.9,initialFireboxTempK:1620,initialSpeedKmh:28,initialWaterLevelFrac:.72,cutawayFrac:.65}]),Ve=new Map(Be.map(e=>[e.id,e]));function He(){return document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`}function Ue(){let e=new URLSearchParams(window.location.search),t=e.get(`preset`),n={...t&&Ve.has(t)?Ve.get(t):Be[0]};if(e.has(`lights`)&&(n.mainLights=e.get(`lights`)!==`0`),e.has(`cutaway`)){let t=Number(e.get(`cutaway`));Number.isFinite(t)&&(n.cutawayFrac=Math.max(0,Math.min(1,t)))}return e.get(`fidelity`)&&(n.fidelityScale=e.get(`fidelity`)),n}function We(e,t){let n=e?.getContext(`2d`);if(!n)return;let r=e.width,i=e.height,a=He();n.fillStyle=a?`#ebe5d8`:`#060c14`,n.fillRect(0,0,r,i);let o=e=>30+Math.max(0,Math.min(1,e))*(r-30-10),s=e=>i-18-Math.max(0,Math.min(23,e))/23*(i-16-18);n.strokeStyle=a?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,n.lineWidth=1;for(let e of[0,5,10,15,20]){let t=s(e);n.beginPath(),n.moveTo(30,t),n.lineTo(r-10,t),n.stroke(),n.fillStyle=a?`#475569`:`#64748b`,n.font=`8.5px ui-monospace, monospace`,n.fillText(`${e}b`,4,t+3)}n.save(),n.strokeStyle=`#facc15`,n.setLineDash([4,3]),n.lineWidth=1.2,n.beginPath(),n.moveTo(30,s(21)),n.lineTo(r-10,s(21)),n.stroke(),n.restore();let c=(e,t,r)=>{if(!(!e||e.length<4)){n.beginPath();for(let t=0;t<e.length;t+=1){let r=o(e[t][0]),i=s(e[t][1]);t===0?n.moveTo(r,i):n.lineTo(r,i)}n.closePath(),n.fillStyle=r,n.fill(),n.strokeStyle=t,n.lineWidth=1.8,n.stroke()}};c(t.hpPvLoop,`#fb923c`,`rgba(251,146,60,0.18)`),c(t.lpPvLoop,`#38bdf8`,`rgba(56,189,248,0.18)`),n.fillStyle=a?`#334155`:`#94a3b8`,n.font=`9px ui-monospace, monospace`,n.fillText(`HP MEP ${t.hpMepBar.toFixed(1)}b · LP ${t.lpMepBar.toFixed(1)}b · Rec ${t.pReceiverBar.toFixed(1)}b`,30,11),n.fillText(`0% Stroke`,30,i-4),n.fillText(`100% V_cyl`,r-58,i-4)}function Ge(e,t,n,r){let i=e?.getContext(`2d`);if(!i)return;let a=e.width,o=e.height,s=He();i.fillStyle=s?`#ebe5d8`:`#060c14`,i.fillRect(0,0,a,o),i.strokeStyle=s?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,i.lineWidth=1;for(let e=0;e<=4;e+=1){let t=16+e/4*(o-16-14);i.beginPath(),i.moveTo(26,t),i.lineTo(a-8,t),i.stroke()}let c=(e,t,n,r)=>{if(!(e.length<2)){i.strokeStyle=r,i.lineWidth=1.8,i.beginPath();for(let r=0;r<e.length;r+=1){let s=26+r/(e.length-1)*(a-26-8),c=Math.max(0,Math.min(1,(e[r]-t)/Math.max(1e-6,n-t))),l=o-14-c*(o-16-14);r===0?i.moveTo(s,l):i.lineTo(s,l)}i.stroke()}};c(t,0,22,`#56f0b8`),c(n,0,6e3,`#f43f5e`),c(r,300,2e3,`#fb923c`),i.fillStyle=s?`#334155`:`#94a3b8`,i.font=`9px ui-monospace, monospace`,i.fillText(`0..22 bar · 0..6000 ihp · 300..2000 K`,6,11)}async function Ke(){let e=i({labId:`locomotive`,title:`ULG Steam Locomotive — SNCF 242 A 1 (Chapelon 1946)`}),t=document.getElementById(`loco-canvas`),n=document.getElementById(`scope-pv`),a=document.getElementById(`scope-boiler`),o=document.getElementById(`loco-shell`),s=document.getElementById(`loco-error`),c=document.getElementById(`loco-preset-list`),l=document.getElementById(`loco-preset-desc`),u=document.getElementById(`loco-preset-pill`),m=document.getElementById(`loco-controls-mount`),h=document.getElementById(`loco-machine-mount`),v=document.getElementById(`loco-cap-badge`),b=document.getElementById(`loco-kv-grid`),x=null;try{x=await f()}catch{x=null}let S;try{S=(await _({label:`ulg-locomotive-242a1-device`})).device}catch(e){s&&(s.hidden=!1,s.textContent=`WebGPU unavailable: ${e?.message||e}`);return}Ee(y());let C=new Map,w=0;await De(new r({artifactCache:{async put(e){w+=1;let t=`ulg-loco://closure/${e.closureId}#${w}`;return C.set(t,e),t},async get(e){return C.get(e)??null},async has(e){return C.has(e)}}}));let T=ze(S,t),E=Ue(),D=E.id,O=E.cutawayFrac??.72,k=E.mainLights===void 0?!0:!!E.mainLights,A=!1,j=E.fidelityScale||`auto`,M=p(x,j),N=!1,P=0,F=0,I=performance.now(),ee=60,L=!1,te=[],R=[],z=[],B={yaw:.36,pitch:.16,distance:33,target:[-2.1,2.35,0]};function ne(){B.yaw=.36,B.pitch=.16,B.distance=33,B.target=[-2.1,2.35,0]}function re(e){return Te(S,{particleCount:Math.min(65536,M.picParticles),materialElementCount:Math.min(24576,M.machineElements),...e})}let V=re(E);function H(){try{let e=new URL(window.location.href);e.searchParams.set(`preset`,D),k?e.searchParams.delete(`lights`):e.searchParams.set(`lights`,`0`),e.searchParams.set(`cutaway`,O.toFixed(2)),j===`auto`?e.searchParams.delete(`fidelity`):e.searchParams.set(`fidelity`,j),window.history.replaceState(null,``,e.toString())}catch{}}function U(e,t,n,r,i,a,o,s){let c=document.createElement(`div`);c.className=`ctrl-row`;let l=document.createElement(`div`);l.className=`ctrl-head`;let u=document.createElement(`span`);u.textContent=e;let d=document.createElement(`b`);d.id=`val-${t}`,d.textContent=o(a),l.append(u,d);let f=document.createElement(`input`);f.type=`range`,f.id=`ctrl-${t}`,f.min=String(n),f.max=String(r),f.step=String(i),f.value=String(a);let p=()=>{let e=Number(f.value);d.textContent=o(e),s(e),H()};return f.addEventListener(`input`,p),f.addEventListener(`change`,p),c.append(l,f),c}function ie(e,t,n,r,i){let a=document.createElement(`div`);a.className=`ctrl-row`;let o=document.createElement(`div`);o.className=`ctrl-head`;let s=document.createElement(`span`);s.textContent=e,o.append(s);let c=document.createElement(`select`);c.id=`ctrl-${t}`;for(let[e,t]of n){let n=document.createElement(`option`);n.value=e,n.textContent=t,e===r&&(n.selected=!0),c.appendChild(n)}return c.addEventListener(`change`,()=>{i(c.value),H()}),a.append(o,c),a}function ae(e,t,n,r){let i=document.createElement(`label`);i.className=`chk-row`;let a=document.createElement(`span`);a.textContent=e;let o=document.createElement(`input`);return o.type=`checkbox`,o.id=`ctrl-${t}`,o.checked=!!n,o.addEventListener(`change`,()=>r(!!o.checked)),i.append(a,o),i}function G(){if(c){c.innerHTML=``;for(let e of Be){let t=document.createElement(`button`);t.type=`button`,t.className=`mode-btn`+(e.id===D?` active`:``),t.innerHTML=`<span>${e.name}</span><small>${e.tag}</small>`,t.addEventListener(`click`,()=>oe(e.id)),c.appendChild(t)}}let e=Ve.get(D)||Be[0];l&&(l.textContent=e.summary),u&&(u.innerHTML=`${e.name} <span class="pill-tag">${e.tag}</span>`);let t=V.getStateParams();if(m){m.innerHTML=``;let e=document.createElement(`div`);e.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-shovel-coal`,n.className=`hdr-btn amber-btn`,n.textContent=`⛏ Shovel Coal (+85 kg)`,n.addEventListener(`click`,()=>{V.shovelCoalBoost(85),K(V.getTelemetry())}),e.appendChild(n),m.append(e,U(`Regulator / Steam Throttle`,`reg`,0,100,1,Math.round(t.regulatorFrac*100),e=>`${Math.round(e)}%`,e=>V.setRuntimeParams({regulatorFrac:e/100})),U(`Walschaerts Reverser / Cut-Off`,`hpcut`,-75,75,1,Math.round(t.hpCutoffFrac*100),e=>e<0?`${Math.round(e)}% REV`:e===0?`0% MID`:`+${Math.round(e)}% FWD`,e=>V.setRuntimeParams({cutoffFrac:e/100})),U(`LP Cut-Off Trim (2× 680×760)`,`lpcut`,-75,75,1,Math.round(t.lpCutoffFrac*100),e=>`${Math.round(e)}%`,e=>V.setRuntimeParams({lpCutoffFrac:e/100})),U(`Mechanical Coal Stoker`,`stoker`,0,150,5,Math.round(t.coalStokerFrac*100),e=>`${Math.round(e)}%`,e=>V.setRuntimeParams({coalStokerFrac:e/100})),U(`Firebox Air Damper (O₂ Draft)`,`damper`,0,100,2,Math.round(t.damperFrac*100),e=>`${Math.round(e)}%`,e=>V.setRuntimeParams({damperFrac:e/100})),U(`ACFI Feedwater Injector`,`inj`,0,100,2,Math.round(t.injectorFrac*100),e=>`${Math.round(e)}%`,e=>V.setRuntimeParams({injectorFrac:e/100})),U(`Westinghouse Air Brake`,`brake`,0,100,2,Math.round(t.brakeFrac*100),e=>`${Math.round(e)}%`,e=>V.setRuntimeParams({brakeFrac:e/100})),U(`Track Grade (‰)`,`grade`,-10,15,.5,t.trackGradePermille,e=>`${e>=0?`+`:``}${e.toFixed(1)}‰`,e=>V.setRuntimeParams({trackGradePermille:e})),U(`Express Consist Mass`,`mass`,0,1200,25,Math.round(t.trainConsistTonnes),e=>`${Math.round(e)} t`,e=>V.setRuntimeParams({trainConsistTonnes:e})),U(`3D Boiler & Cylinder Cutaway`,`cutaway`,0,100,5,Math.round(O*100),e=>`${Math.round(e)}%`,e=>{O=e/100}),ae(`Compound Starting Valve (Live → LP)`,`startv`,t.startingValveOpen,e=>V.setRuntimeParams({startingValveOpen:e})),ae(`Wet Rails (Low Adhesion μ=0.115)`,`wet`,t.wetRails,e=>V.setRuntimeParams({wetRails:e})),ae(`Rail Sanding (+Adhesion)`,`sand`,t.sandingEnabled,e=>V.setRuntimeParams({sandingEnabled:e})))}if(h){h.innerHTML=``;let e=(M.autoTier||M.id||`balanced`).toUpperCase();v&&(v.textContent=`${j===`auto`?`AUTO:${e}`:M.id.toUpperCase()} · ${Math.round(V.particleCount/1024)}k/${Math.round(V.materialElementCount/1024)}k`);let t=document.createElement(`div`);t.style.cssText=`font-family:ui-monospace,monospace;font-size:9.5px;color:var(--muted);line-height:1.35;`,t.textContent=x?`PeerCompute: ${x.summaryBadge}`:`PeerCompute: Default WebGPU Profile`;let n=ie(`PeerCompute Fidelity Scale`,`fidelity-scale`,[[`auto`,`Auto (PeerCompute: ${e})`],[`mobile-compact`,`Mobile Compact (8k · 1k Mats)`],[`balanced`,`Balanced (24k · 4k Mats)`],[`workstation`,`Workstation High (48k · 12k Mats)`],[`ultra`,`Ultra Max (64k · 24k Mats)`]],j,e=>{j=e,M=p(x,j),oe(D)}),r=ae(`✦ Structural Thermal / Hoop-Stress Overlay`,`mat-overlay`,A,e=>{A=e}),i=document.createElement(`div`);i.className=`btn-row`;let a=document.createElement(`button`);a.type=`button`,a.className=`hdr-btn`,a.textContent=x?.benchmark?.overallScore?`⚡ Re-Benchmark (Score ${Math.round(x.benchmark.overallScore)})`:`⚡ Benchmark GPU (PeerCompute)`,a.addEventListener(`click`,async()=>{a.disabled=!0,a.textContent=`Benchmarking…`;try{x=await d({force:!0}),M=p(x,j),oe(D)}catch{a.disabled=!1,a.textContent=`⚡ Benchmark GPU`}}),i.appendChild(a),h.append(t,n,r,i)}}function oe(e){let t=Ve.get(e)||Be[0];D=t.id,t.cutawayFrac!==void 0&&(O=t.cutawayFrac);try{V?.dispose()}catch{}te.length=0,R.length=0,z.length=0,V=re(t),G(),H(),K(V.getTelemetry())}function K(e){let t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};t(`hud-fps`,String(Math.round(ee))),t(`hud-speed`,`${e.speedKmh.toFixed(1)} km/h`),t(`hud-boiler`,`${e.boilerPressureGaugeBar.toFixed(1)} bar`),t(`hud-power`,`${Math.round(e.indicatedHP)} ihp`);let r=document.getElementById(`hud-status-chip`);r&&(e.crownSheetOverheat?(r.textContent=`🔥 CROWN SHEET LOW WATER!`,r.dataset.state=`danger`):e.wheelSlipRatio>.12?(r.textContent=`⚡ WHEEL SLIP (${Math.round(e.wheelSlipRatio*100)}%)`,r.dataset.state=`danger`):e.safetyValveOpen?(r.textContent=`💨 SAFETY VALVES LIFTING (20.4b)`,r.dataset.state=`ignited`):e.indicatedHP>4200?(r.textContent=`🔥 CHAPELON FULL POWER (${Math.round(e.indicatedHP)} ihp)`,r.dataset.state=`ignited`):(r.textContent=`COMPOUND STEAMING`,r.dataset.state=`stable`)),b&&(b.innerHTML=[[`Speed / Drivers`,`${e.speedKmh.toFixed(1)} km/h · ${Math.round(e.wheelRpm)} RPM (1.95 m)`],[`Indicated / Drawbar`,`${Math.round(e.indicatedHP)} ihp (${Math.round(e.indicatedPowerKW)} kW) · ${Math.round(e.drawbarHP)} dbhp`],[`Tractive / Adhesion`,`${e.indicatedTractiveKN.toFixed(1)} kN / ${e.railAdhesionKN.toFixed(1)} kN max`],[`Boiler / Superheat`,`${e.boilerPressureGaugeBar.toFixed(2)} bar · ${Math.round(e.superheatTempC)} °C (Houlet)`],[`3-Cyl Pressures`,`HP ${e.pAdmHpBar.toFixed(1)}b → Rec ${e.pReceiverBar.toFixed(1)}b → Exh ${e.pExhLpBar.toFixed(2)}b`],[`XPBD 20-Link Gear`,`τ ${(e.crankTorqueKNm??0).toFixed(0)} kN·m · Valve ${(e.valveRightDisplacementMm??0).toFixed(0)} mm · err ${((e.maxXpbdErrorM??0)*1e3).toFixed(2)} mm`],[`Coal Combustion (C)`,`${Math.round(e.coalBurnRateKgPerHr)} kg/h · ${e.coalThermalMW.toFixed(1)} MWth (${e.thermalEfficiencyPct.toFixed(1)}% η)`],[`ULG Gate 2 C+O₂→CO₂`,`${(e.reactionEventCount||0).toLocaleString()} rxns (${Math.round(e.reactionRatePerS||0)}/s) · ${e.gpuCo2ParticleCount||0} CO₂`],[`WCSPH Boiler H₂O`,`${e.gpuH2OLiquidCount||0} liq / ${e.gpuH2OVaporCount||0} steam @ ${Math.round(e.gpuAvgWaterTempK||e.boilerWaterTempK)} K`],[`Firebox / Kylchap`,`${Math.round(e.fireboxTempK)} K · Draft ${(e.kylchapDraftNorm*100).toFixed(0)}% · ${e.steamFlowKgS.toFixed(2)} kg/s`],[`Water / Tender Coal`,`Boiler ${Math.round(e.boilerWaterLevelFrac*100)}% · ${(e.tenderCoalKg*.001).toFixed(2)} t C · ${(e.tenderWaterKg*.001).toFixed(1)} m³`],[`Cu Firebox / Fe Boiler`,`Cu ${Math.round(e.gpuMaxCopperFireboxK)} K · Fe ${Math.round(e.gpuMaxSteelBoilerK)} K (${Math.round(e.gpuPeakHoopStressNorm*100)}% σ_y)`],[`Sn Bronze Bearings`,`${Math.round(e.gpuMaxBronzeBearingK)} K · ${e.materialElementCount.toLocaleString()} GPU elements`]].map(([e,t])=>`<div class="kv"><span>${e}</span><b>${t}</b></div>`).join(``)),te.push(e.boilerPressureGaugeBar),R.push(e.indicatedHP),z.push(e.fireboxTempK),te.length>60&&(te.shift(),R.shift(),z.shift()),We(n,e),Ge(a,te,R,z)}let se=document.getElementById(`btn-pause`),ce=document.getElementById(`btn-step`),le=document.getElementById(`btn-reset`),ue=document.getElementById(`btn-main-lights`),de=document.getElementById(`btn-stage-lights`),fe=document.getElementById(`btn-share-link`),pe=document.getElementById(`btn-copy-url`),me=document.getElementById(`btn-reset-cam`),he=document.getElementById(`btn-help`),ge=document.getElementById(`loco-help-modal`),_e=document.getElementById(`btn-help-close`),ve=document.getElementById(`btn-mobile-controls`),ye=document.getElementById(`btn-mobile-telemetry`),be=document.getElementById(`btn-zoom-in`),xe=document.getElementById(`btn-zoom-out`),Se=document.getElementById(`btn-zoom-reset`);function Ce(){ue&&(ue.textContent=k?`💡 Lights: ON`:`🌙 Night Run`,ue.classList.toggle(`amber-btn`,!k)),de&&(de.textContent=k?`💡`:`🌙`)}function we(e){k=!!e,Ce(),H()}ue?.addEventListener(`click`,()=>we(!k)),de?.addEventListener(`click`,()=>we(!k)),Ce(),se?.addEventListener(`click`,()=>{N=!N,se.textContent=N?`▶ Play`:`⏸ Pause`}),ce?.addEventListener(`click`,async()=>{N=!0,se&&(se.textContent=`▶ Play`),K(await V.step({substeps:4,dtS:.08,readTelemetry:!0}))}),le?.addEventListener(`click`,()=>oe(D));let Oe=()=>{H(),navigator.clipboard?.writeText(window.location.href).catch(()=>{})};fe?.addEventListener(`click`,Oe),pe?.addEventListener(`click`,Oe),me?.addEventListener(`click`,ne),be?.addEventListener(`click`,()=>{B.distance=Math.max(5.5,B.distance*.84)}),xe?.addEventListener(`click`,()=>{B.distance=Math.min(55,B.distance*1.18)}),Se?.addEventListener(`click`,ne),he?.addEventListener(`click`,()=>{ge&&(ge.hidden=!1)}),_e?.addEventListener(`click`,()=>{ge&&(ge.hidden=!0)}),ve?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-right-open`),o?.classList.toggle(`mobile-controls-open`)}),ye?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-controls-open`),o?.classList.toggle(`mobile-right-open`)});let q=new Map,J=null;t.addEventListener(`pointerdown`,e=>{if(t.setPointerCapture(e.pointerId),q.set(e.pointerId,{x:e.clientX,y:e.clientY}),q.size===2){let[e,t]=[...q.values()];J=Math.hypot(e.x-t.x,e.y-t.y)}}),t.addEventListener(`pointermove`,e=>{let t=q.get(e.pointerId);if(!t)return;let n=e.clientX-t.x,r=e.clientY-t.y;if(t.x=e.clientX,t.y=e.clientY,q.size===1)B.yaw-=n*.0075,B.pitch=Math.max(-.45,Math.min(1.25,B.pitch+r*.0065));else if(q.size===2){let[e,t]=[...q.values()],n=Math.hypot(e.x-t.x,e.y-t.y);J&&n>10&&(B.distance=Math.max(5.5,Math.min(55,B.distance*(J/n)))),J=n}});let ke=e=>{q.delete(e.pointerId),q.size<2&&(J=null)};t.addEventListener(`pointerup`,ke),t.addEventListener(`pointercancel`,ke),t.addEventListener(`wheel`,e=>{e.preventDefault();let t=g(e);B.distance=Math.max(5.5,Math.min(55,B.distance*Math.exp(t*.0012)))},{passive:!1});function Ae(){let e=t.getBoundingClientRect(),n=Math.min(2,window.devicePixelRatio||1),r=Math.max(64,Math.round(e.width*n)),i=Math.max(64,Math.round(e.height*n));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i)}Ae(),window.addEventListener(`resize`,Ae),G(),K(V.getTelemetry());function Y(){if(L)return;Ae(),F+=1;let e=performance.now();if(e-I>=500&&(ee=F*1e3/(e-I),F=0,I=e),!N){P+=.016;let e=F%5==0,t=V.step({substeps:4,dtS:.05,readTelemetry:e});e&&t.then(e=>{L||K(e)}).catch(()=>{})}T.render({session:V,camera:B,cutawayFrac:O,showMaterialOverlay:A,lightMode:He(),mainLights:k,timeS:P}),L||requestAnimationFrame(Y)}requestAnimationFrame(Y),window.__ulgLocomotiveDemo={specs:W,getState:()=>({presetId:D,paused:N,cutawayFrac:O,mainLights:k,showMaterialOverlay:A,lightMode:He(),fidelityScaleMode:j,fidelityCfg:M,telemetry:V.getTelemetry(),params:V.getStateParams(),camera:{...B}}),setPreset:e=>(oe(e),V.getTelemetry()),setMainLights:e=>(we(e),k),setCutaway:e=>(O=Math.max(0,Math.min(1,Number(e))),O),setCamera:({yaw:e,pitch:t,distance:n,target:r}={})=>(Number.isFinite(e)&&(B.yaw=e),Number.isFinite(t)&&(B.pitch=t),Number.isFinite(n)&&(B.distance=n),Array.isArray(r)&&r.length===3&&(B.target=[...r]),{...B}),setMaterialOverlay:e=>(A=!!e,G(),A),setFidelityScale:e=>(j=String(e||`auto`),M=p(x,j),oe(D),M),setParams:e=>(V.setRuntimeParams(e),G(),K(V.getTelemetry()),V.getTelemetry()),stepOnce:async(e=6)=>{let t=V.getTelemetry();for(let n=0;n<e;n+=1)t=await V.step({substeps:4,dtS:.08,readTelemetry:n===e-1||n%3==2});return K(t),T.render({session:V,camera:B,cutawayFrac:O,showMaterialOverlay:A,lightMode:He(),mainLights:k,timeS:P}),t},capturePng:()=>t.toDataURL(`image/png`),dispose:()=>{L=!0,V.dispose(),T.dispose(),e?.dispose?.()}}}typeof document<`u`&&Ke();
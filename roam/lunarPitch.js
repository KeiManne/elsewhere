const {min,max,abs,cos,sin,PI,round,hypot,pow}=Math;
const ease=a=>{a=min(1,max(0,a));return a*a*(3-2*a)};
export const IMPACT_TIME=1.95,SWING_WINDOW=.184,SWEET_SPOT=.24,BOUNDARY_METRES=29;
const BEST_KEY='km.sol.oval.v1',STREAK_KEY='km.sol.oval.streak.v1',BEST_STREAK_KEY='km.sol.oval.bestStreak.v1';

// Classify swing timing against the popping crease so both the pitch and
// tests share exact sweet-spot, clean-strike and edge boundaries.
export function classifySwing(time){
 const timing=(time-IMPACT_TIME)/SWING_WINDOW;
 if(timing<-1)return {timing,contact:false,grade:'tooEarly',label:'Too early'};
 if(timing>1)return {timing,contact:false,grade:'tooLate',label:'Too late'};
 const delta=abs(timing);
 if(delta<=SWEET_SPOT)return {timing,contact:true,grade:'sweet',label:'Middled'};
 if(delta<=.56)return {timing,contact:true,grade:'clean',label:'Clean strike'};
 if(delta<=.78)return {timing,contact:true,grade:timing<0?'early':'late',label:timing<0?'Early pull':'Late cut'};
 return {timing,contact:true,grade:'edge',label:'Thick edge'}
}

// Track best carry distance and consecutive sixes per profile in storage.
export function ovalProfile(storage){
 const read=(key,cap)=>max(0,min(cap,Number(storage?.getItem?.(key))|0));
 const write=(key,val)=>storage?.setItem?.(key,String(val));
 let best=read(BEST_KEY,999);
 let streak=read(STREAK_KEY,99);
 let bestStreak=max(streak,read(BEST_STREAK_KEY,99));
 return {
   get best(){return best},
   get streak(){return streak},
   get bestStreak(){return bestStreak},
   recordHit(carry){
     const metres=max(0,min(999,round(carry)));
     const six=metres>=BOUNDARY_METRES;
     const newBest=metres>best;
     if(newBest){best=metres;write(BEST_KEY,best)}
     if(six)streak=min(99,streak+1);
     else streak=0;
     write(STREAK_KEY,streak);
     const newStreakBest=streak>bestStreak;
     if(newStreakBest){bestStreak=streak;write(BEST_STREAK_KEY,bestStreak)}
     return {best,streak,bestStreak,six,newBest,newStreakBest}
   },
   recordMiss(){
     streak=0;write(STREAK_KEY,0);
     return {best,streak:0,bestStreak,six:false,newBest:false,newStreakBest:false}
   }
 }
}

// Carry ends at first contact with the same crater that the pilot can walk
// across. Early shots go through midwicket, late ones go fine to third man.
export function driveBall(time,height,site,base){
 const swing=classifySwing(time);
 if(!swing.contact)return null;
 const {timing,grade,label}=swing;
 const middle=max(0,1-timing*timing),yaw=timing*1.006;
 const sweet=grade==='sweet';
 const sweetPop=sweet?1-abs(timing)/SWEET_SPOT:0;
 const pace=6.8+20.6*pow(middle,1.15)+3.6*sweetPop;
 const up=.38+12.6*pow(middle,1.5)+2.78*sweetPop;
 const vx=sin(yaw)*pace,vz=-cos(yaw)*pace;
 const {x,z}=site.field;
 const arc=t=>base+.87+t*(up-.5*site.gravity*t);
 let lo=0,hi=.045;
 while(hi<36&&arc(hi)>height(x+hi*vx,z-.79+hi*vz)+.062){lo=hi;hi+=.045}
 for(let i=0;i<10;i++){
   const m=(lo+hi)*.5;
   if(arc(m)>height(x+m*vx,z-.79+m*vz)+.062)lo=m;else hi=m
 }
 const landX=vx*hi,landZ=-.79+vz*hi,landY=height(x+landX,z+landZ)-base;
 const apexTime=up/site.gravity,peak=round((arc(apexTime)-base)*10)/10;
 const carry=round(pace*hi);
 return {vx,vz,arc,span:hi,carry,six:carry>=BOUNDARY_METRES,peak,landX,landY,landZ,timing,grade,label,sweet}
}

export function lunarPitch(T,kit,site,base,height){
 const {box,tube,weld,rig,gold,white,black,alloy}=kit;
 const red=0xb21f20,green=0x24493e;
 // A roll-out strip pegged through the corners. The wicket at the far end
 // carries a twin-wheel bowling machine and a white sightscreen.
 for(let i=0;i<11;i++)box(3.29,.065,2.077,i%2?0x997757:0xb39266,0,.02,1.3-i*2.08);
 for(const side of [-1,1]){
   box(.13,.081,22.88,green,side*1.708,.024,-9.1);
   for(let i=0;i<=11;i++)tube(.045,.078,alloy,side*1.706,.045,2.28-i*2.066);
   for(const z of [-18.47,-.3])box(.046,.014,2.36,white,1.283*side,.062,z);
   for(const z of [-17.4,-1.32])box(.055,.019,1.21,white,side*.9,.069,z);
   for(const z of [-12.95,-5.27])box(.125,.051,8.1,0xa86429,2.46*side,.04,z);
   for(let j=0;j<9;j++)box(.059,.059,.27,black,2.46*side,.057,-1.38-1.936*j)
 }
 for(const z of [-19.21,-18.02,-1.17,.08])box(3.32,.015,.053,white,0,.061,z);
 for(let i=-1;i<=1;i++){
   tube(.023,.741,0xeee6c9,i*.112,.435,.163);
   for(const y of [.27,.345,.669])tube(.025,.04,red,i*.112,y,.163)
 }
 for(const side of [-1,1]){
   const x=side*2.54;
   tube(.069,4.3,alloy,x,2.135,-21.18);
   box(.48,.31,1.45,black,x,.166,-21.18);
   for(const z of [-20.77,-21.58])box(.545,.34,.097,gold,x,.174,z);
   box(.142,.18,1.3,alloy,.469*side,.175,-18.42);
   box(.117,1.24,.14,gold,.369*side,.743,-18.42,0,0,.157*side);
   tube(.28,.225,black,.323*side,1.203,-18.25,0,0,0);
   tube(.26,.229,red,.323*side,1.203,-18.25);
   tube(.18,.245,alloy,.323*side,1.203,-18.25)
 }
 for(let i=0;i<14;i++)box(5.05,.233,.079,0xede0be,0,.71+i*.253,-21.18,-.18);
 box(.93,.64,1.06,green,0,1.201,-18.93);
 box(.69,.49,.069,black,0,1.201,-18.36);
 for(const s of [-1,1]){
   for(let i=0;i<4;i++)tube(.31,.133,i%2?white:red,.23*s,1.51+i*.13,-19.03)
 }
 for(let i=0;i<32;i++){
   const a=i*PI/16,x=15*sin(a),z=23*cos(a)-6;
   tube(.031,1.22,alloy,x,.61,z);
   tube(.053,.33,i%2?red:white,x,1.15,z)
 }
 // Pitch-side corner-cube mirror pylons that glint on a six or new record.
 for(const side of [-1,1]){
   const mx=side*4.65,mz=-15.6;
   box(.52,.14,.52,black,mx,.07,mz);
   tube(.055,1.58,alloy,mx,.86,mz);
   box(.64,.52,.11,white,mx,1.74,mz,-.26,side*-.22);
   box(.69,.06,.14,gold,mx,2.01,mz,-.26,side*-.22);
   box(.69,.06,.14,gold,mx,1.47,mz,-.26,side*-.22)
 }
 // A black flight case doubles as the distance board.
 box(2.93,1.36,.21,black,-3.29,1.61,-2.78);
 for(let i=0;i<2;i++){
   tube(.055,1.42,alloy,-4.36+i*2.14,.73,-2.78);
   box(.21,.12,.85,black,-4.36+i*2.14,.08,-2.78);
   box(2.97,.066,.242,gold,-3.29,1.61+.671*(2*i-1),-2.78)
 }
 weld();
 const lamp=new T.Mesh(new T.SphereGeometry(.153,16,10),new T.MeshBasicMaterial({color:0xff2e16}));
 rig.add(lamp);lamp.position.set(0,2.157,-18.97);
 const leds=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:new T.Color(3,1.25,.24)}),21);
 rig.add(leds);leds.frustumCulled=false;
 // Sixes streak pips along the top trim of the flight-case scoreboard.
 const streakPips=new T.InstancedMesh(new T.BoxGeometry(.18,.075,.045),new T.MeshBasicMaterial({color:0xffe072,toneMapped:false}),6);
 rig.add(streakPips);streakPips.frustumCulled=false;streakPips.count=0;
 const scratchObj=new T.Object3D();
 function score(v,streakCount=0){
   const segments=[63,6,91,79,102,109,125,7,127,111];
   leds.count=0;
   let val=max(0,min(999,round(v)));
   for(let d=0;d<3;d++){
     const mask=segments[val%10];val=Math.floor(val/10);
     for(let i=0;i<7;i++){
       if((mask&(1<<i))===0)continue;
       const x=[0,1,1,0,-1,-1,0][i],y=[2,1,-1,-2,-1,1,0][i];
       scratchObj.position.set(-3.29+(1-d)*.773+.263*x,1.61+.22*y,-2.662);
       scratchObj.rotation.set(0,0,0);
       scratchObj.scale.set(x?.075:.479,x?.389:.069,.022);scratchObj.updateMatrix();leds.setMatrixAt(leds.count++,scratchObj.matrix)
     }
   }
   leds.instanceMatrix.needsUpdate=true;
   const lit=max(0,min(6,streakCount));
   streakPips.count=lit;
   for(let i=0;i<lit;i++){
     scratchObj.position.set(-4.18+i*.356,2.35,-2.67);
     scratchObj.rotation.set(0,0,0);scratchObj.scale.set(1,1,1);
     scratchObj.updateMatrix();streakPips.setMatrixAt(i,scratchObj.matrix)
   }
   if(lit)streakPips.instanceMatrix.needsUpdate=true
 }
 for(const x of [-.056,.056])tube(.013,.127,gold,x,0,0,0,0,PI/2);
 const bails=weld();bails.position.set(0,.82,.163);
 const ball=new T.Mesh(new T.SphereGeometry(.084,22,14),new T.MeshStandardMaterial({color:0xed2012,roughness:.35,emissive:0x960e03}));
 const seam=new T.Mesh(new T.TorusGeometry(.084,.004,6,26),new T.MeshBasicMaterial({color:white}));
 ball.add(seam);ball.castShadow=true;ball.visible=false;rig.add(ball);
 // Luminous crease timing strip and sweet-spot contact ring.
 const creaseMat=new T.MeshBasicMaterial({color:0x62ffbe,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const creaseBar=new T.Mesh(new T.PlaneGeometry(3.1,.16),creaseMat);
 creaseBar.rotation.x=-PI/2;creaseBar.position.set(0,.074,-.79);creaseBar.visible=false;rig.add(creaseBar);
 const contactMat=new T.MeshBasicMaterial({color:0xffe98a,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});
 const contactRing=new T.Mesh(new T.RingGeometry(.22,.36,28),contactMat);
 contactRing.position.set(0,.92,-.79);contactRing.visible=false;rig.add(contactRing);
 // Luminous trajectory arc and glowing trail beads drawn along the real 1/6 g parabola.
 const ARC_STEPS=52;
 const arcPositions=new Float32Array(ARC_STEPS*3);
 const arcGeom=new T.BufferGeometry();
 const arcAttr=new T.BufferAttribute(arcPositions,3);
 arcAttr.setUsage(T.DynamicDrawUsage);
 arcGeom.setAttribute('position',arcAttr);
 arcGeom.setDrawRange(0,0);
 const arcMat=new T.LineBasicMaterial({color:0xffe796,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const arcLine=new T.Line(arcGeom,arcMat);
 arcLine.frustumCulled=false;arcLine.visible=false;rig.add(arcLine);
 const TRAIL_BEADS=16;
 const beadMat=new T.MeshBasicMaterial({color:0xffe796,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const trailBeads=new T.InstancedMesh(new T.SphereGeometry(.095,8,6),beadMat,TRAIL_BEADS);
 trailBeads.frustumCulled=false;trailBeads.visible=false;rig.add(trailBeads);
 // Ballistic lunar landing dust puff (follows 1/6 g vacuum trajectories).
 const DUST_COUNT=28;
 const dustMat=new T.MeshBasicMaterial({color:0xd8d5cf,transparent:true,opacity:0,depthWrite:false});
 const dustMesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),dustMat,DUST_COUNT);
 dustMesh.frustumCulled=false;dustMesh.visible=false;rig.add(dustMesh);
 const dustRingMat=new T.MeshBasicMaterial({color:0xe8e4dc,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
 const dustRing=new T.Mesh(new T.RingGeometry(.55,1,24),dustRingMat);
 dustRing.rotation.x=-PI/2;dustRing.visible=false;rig.add(dustRing);
 const dustGrains=Array.from({length:DUST_COUNT},(_,i)=>{
   const a=i*2.399963,spread=.35+((i*17)%11)/11;
   return {ax:cos(a)*spread,az:sin(a)*spread,up:.55+((i*13)%9)/9,size:.14+((i*7)%5)*.055,spin:((i%2)?1:-1)*(1.4+i*.15)}
 });
 // Pitch-side mirror glint celebration stars and skyward beams.
 const mirrors=[-1,1].map(side=>{
   const mx=side*4.65,mz=-15.6;
   const mBeam=new T.Mesh(new T.CylinderGeometry(.032,.01,16,6),new T.MeshBasicMaterial({color:0xc9f0ff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
   mBeam.position.set(mx,9.75,mz);mBeam.visible=false;rig.add(mBeam);
   const mFlare=new T.Mesh(new T.OctahedronGeometry(.22,0),new T.MeshBasicMaterial({color:0xfff2ba,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
   mFlare.position.set(mx,1.76,mz+.14);mFlare.visible=false;rig.add(mFlare);
   return {beam:mBeam,flare:mFlare,side}
 });
 box(.142,.746,.059,0xe1aa59,0,-.526,0);
 box(.117,.625,.027,0xb98438,0,-.514,.033);
 box(.118,.23,.079,green,0,-.342,0);
 for(let i=0;i<3;i++)box(.071,.012,.083,white,0,-.308-.031*i,0,0,-.43);
 tube(.023,.358,black,0,-.02,0);
 const bat=weld();bat.visible=false;
 function begin(api,camera,complete){
   const profile=ovalProfile(api.storage);
   score(profile.best,profile.streak);
   let time=-1,hit=null,swing=-1,captured=false,count=0,earlySwing=false;
   let contactFlash=0,mirrorGlint=0,mirrorStrength=0,dustAge=-1,dustScale=1,dustX=0,dustY=0,dustZ=0;
   const view=camera.quaternion.clone(),eye=camera.position.clone(),aim=new T.Vector3();
   const at=(x,y,z)=>aim.set(x,y,z).add(rig.position);
   function clearFx(){
     creaseBar.visible=contactRing.visible=arcLine.visible=trailBeads.visible=false;
     dustMesh.visible=dustRing.visible=false;dustAge=-1;
     contactFlash=0;
     for(const m of mirrors)m.beam.visible=m.flare.visible=false
   }
   function exit(){
     time=-1;ball.visible=bat.visible=false;
     bails.position.set(0,.82,.163);bails.rotation.set(0,0,0);
     lamp.material.color.set(0xff3314);
     clearFx();
     score(profile.best,profile.streak);
     camera.position.copy(eye);camera.quaternion.copy(view)
   }
   function updateArc(sec){
     if(!hit)return;
     const samples=min(ARC_STEPS,max(2,round(2+48*min(1,sec/max(.1,hit.span)))));
     for(let i=0;i<samples;i++){
       const s=sec*i/(samples-1);
       arcPositions[i*3]=hit.vx*s;
       arcPositions[i*3+1]=hit.arc(s)-base;
       arcPositions[i*3+2]=-.79+hit.vz*s
     }
     arcAttr.needsUpdate=true;
     arcGeom.setDrawRange(0,samples);
     const col=hit.sweet?0xffe796:hit.six?0xff9b54:0xffcdc2;
     arcMat.color.setHex(col);
     arcMat.opacity=(hit.sweet?.92:hit.six?.74:.5)*(1-ease((count-.35)/.75));
     arcLine.visible=arcMat.opacity>.02;
     if(api.reduced){trailBeads.visible=false;return}
     const tailSpan=min(sec,hit.sweet?2.4:1.5);
     let n=0;
     for(let i=0;i<TRAIL_BEADS;i++){
       const f=(i+1)/TRAIL_BEADS,s=sec-tailSpan*f;
       if(s<0)break;
       const r=(1-f)*(.65+min(1.6,sec*.32))*(hit.sweet?1.35:1);
       scratchObj.position.set(hit.vx*s,hit.arc(s)-base,-.79+hit.vz*s);
       scratchObj.rotation.set(0,0,0);scratchObj.scale.setScalar(r);
       scratchObj.updateMatrix();trailBeads.setMatrixAt(n++,scratchObj.matrix)
     }
     trailBeads.count=n;
     beadMat.color.setHex(col);
     beadMat.opacity=.78*(1-ease((count-.2)/.65));
     trailBeads.visible=n>0&&beadMat.opacity>.02;
     if(n)trailBeads.instanceMatrix.needsUpdate=true
   }
   function updateDust(dt){
     if(dustAge<0)return;
     dustAge+=dt;
     const dur=api.reduced?.85:1.65;
     const u=dustAge/dur;
     if(u>=1){dustMesh.visible=dustRing.visible=false;dustAge=-1;return}
     const fade=1-ease((u-.28)/.72);
     dustRing.visible=true;
     dustRing.position.set(dustX,dustY+.08,dustZ);
     dustRing.scale.setScalar(dustScale*(.7+u*5.4));
     dustRingMat.opacity=.54*fade;
     if(api.reduced){dustMesh.visible=false;return}
     dustMesh.visible=true;dustMat.opacity=.72*fade;
     const t=dustAge,g=site.gravity;
     for(let i=0;i<DUST_COUNT;i++){
       const p=dustGrains[i];
       const speed=dustScale*3.4;
       const py=max(.06,p.up*speed*t-.5*g*t*t);
       const rad=p.size*dustScale*(.65+u*1.75)*(1-.4*u);
       scratchObj.position.set(dustX+p.ax*speed*t,dustY+py,dustZ+p.az*speed*t);
       scratchObj.rotation.set(t*p.spin,t*p.spin*.7,0);
       scratchObj.scale.setScalar(rad);scratchObj.updateMatrix();
       dustMesh.setMatrixAt(i,scratchObj.matrix)
     }
     dustMesh.count=DUST_COUNT;dustMesh.instanceMatrix.needsUpdate=true
   }
   function updateMirrors(dt,t){
     if(mirrorGlint<=0){
       for(const m of mirrors)m.beam.visible=m.flare.visible=false;
       return
     }
     mirrorGlint=max(0,mirrorGlint-dt);
     const phase=1-mirrorGlint/1.55;
     const env=ease(phase/.16)*(1-ease((phase-.52)/.48))*mirrorStrength;
     for(const m of mirrors){
       const wave=api.reduced?1:.65+.35*sin(t*18+m.side*1.5);
       m.flare.visible=env>.02;
       m.flare.scale.setScalar((.85+1.35*env)*wave);
       m.flare.rotation.y=t*3.2*m.side;
       m.flare.material.opacity=min(1,env*1.1);
       m.beam.visible=!api.reduced&&env>.06;
       m.beam.material.opacity=min(.72,env*.56*wave)
     }
   }
   function act(){
     if(time<0){
       eye.copy(camera.position);view.copy(camera.quaternion);
       captured=false;swing=-1;hit=null;time=0;count=0;earlySwing=false;
       clearFx();score(profile.best,profile.streak);
       bat.visible=true;api.foley('gear',.57);api.note('Swing as the red ball reaches the white line.',1.56);
       return
     }
     if(captured||swing>=0||time>IMPACT_TIME+SWING_WINDOW)return;
     swing=time;
     const check=classifySwing(swing);
     hit=driveBall(swing,height,site,base);
     if(hit){
       ball.visible=true;contactFlash=1;
       contactRing.visible=!api.reduced;
       contactMat.color.setHex(hit.sweet?0xffe796:hit.six?0x76ffcf:0xffb896);
       if(hit.sweet){
         api.foley('smack',1.16);api.foley('knock',1);api.foley('snapRing',.46);
         mirrorGlint=1.55;mirrorStrength=1
       }else if(hit.six){
         api.foley('smack',.95);api.foley('knock',.85)
       }else{
         api.foley('knock',.74);api.foley('crateBreak',.28)
       }
       api.note(hit.sweet?'Middled. Watch it fly.':hit.label+'.',1.25);
       complete()
     }else{
       earlySwing=check.grade==='tooEarly';
       api.foley('swing',.74);
       if(earlySwing)api.note('Too early. Wait for the white line.',1.35)
     }
   }
   function step(dt,t){
     updateMirrors(dt,t);
     if(time<0){updateDust(dt);return}
     camera.position.copy(at(0,1.582,1.258));
     const previous=time;time+=dt;
     const release=IMPACT_TIME-1.297;
     if(previous<release&&time>=release)api.foley('latch',.75);
     const timingNow=(time-IMPACT_TIME)/SWING_WINDOW;
     const inWindow=time>=release&&swing<0&&abs(timingNow)<=1.25;
     const inSweet=inWindow&&abs(timingNow)<=SWEET_SPOT;
     lamp.material.color.setHex(time<release?0xff3711:inSweet?0xffe875:0x56ffbd);
     if(inWindow&&!hit){
       const proximity=1-min(1,abs(timingNow)/1.25);
       creaseBar.visible=true;
       creaseBar.scale.set(1.05-.42*proximity,inSweet?1.55:1,1);
       creaseMat.color.setHex(inSweet?0xffe875:0x56ffbd);
       creaseMat.opacity=(.18+.62*proximity)*(inSweet?1.1:.78)
     }else creaseBar.visible=false;
     if(contactFlash>0){
       contactFlash=max(0,contactFlash-dt*3.4);
       const u=1-contactFlash;
       contactRing.visible=!api.reduced&&contactFlash>.02;
       contactRing.scale.setScalar(.8+u*(hit?.sweet?4.2:2.6));
       contactMat.opacity=contactFlash*(hit?.sweet?.92:.58)
     }
     let blend=ease(time/.42),u=max(0,(time-release)/(IMPACT_TIME-release));
     const age=swing>=0?time-swing:0;
     if(hit){
       const sec=min(hit.span,age+.5*max(0,age-.24)**2*2.08);
       const x=hit.vx*sec,z=-.79+hit.vz*sec,y=hit.arc(sec)-base;
       ball.position.set(x,y,z);
       updateArc(sec);
       const track=api.reduced?0:ease((age-.12)/.48)*ease((sec-1)/4);
       if(track){
         const trail=max(0,sec-1.13);
         const a=trail*hit.vx+1.91,b=trail*hit.vz-.79;
         const floor=height(a+site.field.x,b+site.field.z)-base;
         camera.position.lerp(at(a,max(floor+3.4,hit.arc(trail)-base+2.51),b),track)
       }
       if(sec>=hit.span){
         if(!captured){
           const res=profile.recordHit(hit.carry);
           score(hit.carry,res.streak);captured=true;
           dustAge=0;dustX=hit.landX;dustY=hit.landY;dustZ=hit.landZ;
           dustScale=1+min(2.4,hit.carry/110);
           api.foley('moonBoot',min(1,.58+hit.carry/420));
           if(res.six){
             mirrorGlint=1.55;mirrorStrength=hit.sweet||res.newBest?1:.72;
             api.foley('survey',.62);
             if(res.streak>=3||res.newBest)api.foley('encore',.48);
             else if(hit.sweet||res.streak>=2)api.foley('clap',.52)
           }
           const streakLine=res.streak>=2?' '+res.streak+' sixes in a row.':'';
           const bestLine=res.newBest?' New best.':'';
           const message=hit.sweet
             ?'Middled. '+hit.carry+' metres.'+bestLine+streakLine
             :res.six
               ?'Six. '+hit.carry+' metres.'+bestLine+streakLine
               :hit.label+'. '+hit.carry+' metres. Best '+res.best+' metres.';
           api.note(message,3.6);
           const carryRes=api.passport?.submit('moon_six',hit.carry);
           if(res.streak>0)api.passport?.submit('moon_streak',res.streak,{silent:Boolean(carryRes?.newTier)})
         }
         count+=dt
       }
       ball.scale.setScalar(1+min(3,sec*.993));bat.visible=age<.48;
       if(count>.68)blend=1-ease((count-.68)/.58)
     }else{
       const flight=u<.8?u*1.123:.8984+.508*(u-.8);
       ball.position.set(.12+.092*flight,.995+.447*flight-.6*flight*flight,-18.17+17.38*flight);
       ball.visible=time>=release;
       if(time>IMPACT_TIME+SWING_WINDOW){
         const f=min(1,(time-IMPACT_TIME-SWING_WINDOW)*1.33);
         bails.position.set(-.61*f,.82+1.436*f-2.16*f*f,.163+2.72*f);bails.rotation.y=12*f;
         if(!captured)captureMiss();
         count+=dt;blend*=1-ease((count-.72)/.54);
         ball.visible=false
       }
       ball.scale.setScalar(1)
     }
     updateDust(dt);
     const sweep=swing<0?0:ease(age/.21);
     bat.position.set(.289-.611*sweep,1.21+sweep*.113,.41-sweep*.71);
     bat.rotation.set(.31+1.676*sweep,.15,.19-1.34*sweep,'ZXY');
     ball.rotation.y=time*8.16;ball.rotation.x=time*2.61;
     if(hit&&!api.reduced)camera.lookAt(at(ball.position.x,ball.position.y,ball.position.z));
     else camera.lookAt(at(0,.322,-4.25));
     if(api.reduced)blend=blend===0?0:1;
     camera.position.lerp(eye,1-blend);camera.quaternion.slerp(view,1-blend);
     if(count>1.36)exit()
   }
   function captureMiss(){
     captured=true;
     const hadStreak=profile.streak;
     profile.recordMiss();
     score(profile.best,0);
     api.foley('knock',.73);api.foley('rattle',.77);
     const reason=earlySwing?'Swung too early. Bowled.':'Bowled. Have another go.';
     api.note(hadStreak>=2?reason+' Streak ended at '+hadStreak+'.':reason,2.8)
   }
   return {step,act,exit,get playing(){return time>=0},get use(){return time<0?'Face a ball':swing<0&&time<IMPACT_TIME+SWING_WINDOW?'Swing':''},
     get caption(){
       if(hit)return round(min(hit.carry,hypot(ball.position.x,ball.position.z)))+' m, '+hit.label+(profile.best?' (Best '+profile.best+' m)':'');
       if(profile.best){
         const s=profile.streak?(', '+profile.streak+' six'+(profile.streak===1?'':'es')+' running'):profile.bestStreak>=2?(', best streak '+profile.bestStreak):'';
         return 'Best '+profile.best+' m'+s
       }
       return time>=0?'Swing on the white line':'Lunar gravity 1.62 m/s²'
     }}
 }
 return {begin,blocks:[[0,-18.37,.91],[-3.29,-2.78,1.73],[-2.53,-21.18,.73],[2.53,-21.18,.73],[0,.16,.48],[-4.65,-15.6,.55],[4.65,-15.6,.55]]}
}

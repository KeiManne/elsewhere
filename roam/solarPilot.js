import {flyby,ringCrossing} from './flyby.js';
import {ringNearMiss} from './ringIce.js';
import {earth,sun,inOrbit,cruiseSpeed,impactSpeed,rangeText} from './ephemeris.js';

const {min,max,sqrt,cos,sin,exp,abs}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const rate=(dt,s)=>1-exp(-s*dt);

// Select the nearest surface hit by a ray, never a body behind it.
// Allow a little angular leeway around tiny discs only in clear sky.
export function findPlanet(bodies,eye,ray,margin,held=null){
 let distance=Infinity,gap=Infinity,hit=null,near=null;
 for(const b of bodies){
   const x=b.centre.x-eye.x,y=b.centre.y-eye.y,z=b.centre.z-eye.z;
   const along=x*ray.x+y*ray.y+z*ray.z;
   if(along<=0)continue;
   const d=x*x+y*y+z*z,side=max(0,d-along*along);
   if(side<=b.r*b.r){
     const t=along-sqrt(b.r*b.r-side);
     if(t<distance){distance=t;hit=b}
   }else if(!hit){
     const miss=Math.atan2(sqrt(side),along)-Math.asin(b.r/sqrt(d));
     if(miss<gap&&miss<margin*(b===held?1.52:1)){near=b;gap=miss}
   }
 }
 return hit||near
}

// In this frame the star is at zero. The position and axes are shared
// with the skiff, the shadow caster and the cockpit. A jump changes frame
// once under the transit flare, then every metre is piloted or flown.
export function solarPilot(T,bodies,p,forward,lift,course,api,orbit=false){
 const V=()=>new T.Vector3(),up=V().set(0,1,0),radial=V(),wanted=V(),side=V(),normal=V();
 const turn=new T.Quaternion(),zero=new T.Quaternion();
 const ship={course,mode:'flight',locked:true,bank:0,speed:620,heat:0,warning:'',loss:'',entry:false,range:0,nearest:0,sight:null,nearMiss:null,inRingGap:false};
 let touch=0,charging=false,ring=0,nearCool=0,gapCool=0,climb;
 const saturnTilt={x:sin(bodies[8-earth].tilt*Math.PI/180),y:cos(bodies[8-earth].tilt*Math.PI/180)};
 const before=V();
 function startPass(){
   if(ship.mode!=='orbit'||ship.course<7||ship.course>10)return;
   ship.pass=flyby(T,bodies[ship.course-earth],p,forward,lift);
   ship.mode='pass'
 }
 function target(i){
   if(i===ship.course&&ship.mode==='orbit')return;
   // Resuming from below the safety radius used to snap the skiff
   // thousands of kilometres out in a single tick.
   climb=(!ship.locked||climb)?pullOut(i):null;
   ship.sight=null;ship.pass=null;ship.course=i;ship.mode='flight';ship.locked=true;ship.speed=min(ship.speed,900);
   ship.warning='';ship.entry=false;
   if(climb)ship.mode='climb'
 }
 function pullOut(i){
   for(const body of bodies){
     const radius=p.distanceTo(body.centre);
     const end=body.index===i?inOrbit(body):body.r*(body.index===sun?1.48:1.09);
     if(radius>=end)continue;
     const outward=V().subVectors(p,body.centre).normalize();
     const along=forward.clone().projectOnPlane(outward);
     if(along.lengthSq()<.001)along.copy(lift).projectOnPlane(outward);
     if(along.lengthSq()<.001)along.crossVectors(abs(outward.y)>.99?side.set(1,0,0):up,outward);
     const rise=end-radius;
     return {body,radius,rise,outward,along:along.normalize(),time:0,duration:.85+3*rise/body.r}
   }
   return null
 }
 function climbOut(dt){
   const {body,outward,along,duration,rise}=climb;
   const u=min(1,(climb.time+=dt)/duration),angle=.134*u*duration;
   const radius=climb.radius+rise*smooth(u);
   radial.copy(outward).multiplyScalar(cos(angle)).addScaledVector(along,sin(angle));
   side.copy(along).multiplyScalar(cos(angle)).addScaledVector(outward,-sin(angle));
   p.copy(body.centre).addScaledVector(radial,radius);
   // Match both the tangent and speed of a circular orbit at the top.
   const vertical=6*rise*u*(1-u)/duration,horizontal=.134*radius;
   forward.copy(side).multiplyScalar(horizontal).addScaledVector(radial,vertical).normalize();
   lift.copy(radial).multiplyScalar(horizontal).addScaledVector(side,-vertical).normalize();
   ship.speed=Math.hypot(horizontal,vertical);
   ship.bank+=(-.1-.32*sin(Math.PI*u)-ship.bank)*rate(dt,5);
   if(u===1){
     climb=null;
     if(ship.course===body.index)capture(body.index);
     else ship.mode='flight'
   }
 }
 function capture(i){
   const b=bodies[i-earth];
   ship.pass=null;ship.course=i;ship.mode='orbit';ship.locked=true;
   lift.subVectors(p,b.centre).normalize();
   forward.projectOnPlane(lift);
   if(forward.lengthSq()<.001)forward.crossVectors(abs(lift.y)>.99?side.set(1,0,0):up,lift);
   forward.normalize();
   ship.speed=min(ship.speed,b.r*.31);
   ship.entry=true;ship.warning='';api.foley('switch',.68)
 }
 // Enter the system on the Australia side of Earth. A fixed entry point
 // makes it possible to find the Moon manually on a return trip.
 p.set(29340,-1820,10790);
 forward.subVectors(bodies[course-earth].centre,p).normalize();lift.copy(up);
 if(orbit){
   p.sub(bodies[0].centre).setLength(inOrbit(bodies[0])).add(bodies[0].centre);
   capture(earth);ship.entry=false;ship.speed=191
 }
 function update(dt,input){
   const b=bodies[ship.course-earth],sunBody=bodies[sun-earth];
   const bank=input.x*dt*1.64+input.lookX*.0036;
   const tilt=(+input.jump- +input.crouch)*dt*1.1-input.lookY*.0035;
   before.copy(p);
   if(!ship.pass&&(abs(bank)>.0004||abs(tilt)>.0004)){
     climb=null;ship.mode='flight';ship.locked=false
   }
   ship.entry=false;ship.warning='';ship.nearMiss=null;ship.inRingGap=false;touch-=dt;ring-=dt;nearCool=max(0,nearCool-dt);gapCool=max(0,gapCool-dt);
   const boost=input.boost||input.z>.25,braking=input.z<-.24;
   const d=p.distanceTo(b.centre),orbitRadius=inOrbit(b);
   if(climb)climbOut(dt);
   else if(ship.pass){
     const done=ship.pass.step(dt,input);
     ship.speed=ship.pass.speed;
     ship.bank+=(ship.pass.bank-ship.bank)*rate(dt,4.3);
     if(done)capture(ship.course)
   }else if(ship.mode==='orbit'){
     const radius=orbitRadius+(d-orbitRadius)*exp(-dt*2.72);
     ship.speed+=(b.r*(braking?0:boost?.314:.134)-ship.speed)*rate(dt,2.38);
     radial.subVectors(p,b.centre).normalize();
     const angle=dt*ship.speed/radius;
     lift.copy(radial).multiplyScalar(cos(angle)).addScaledVector(forward,sin(angle)).normalize();
     forward.multiplyScalar(cos(angle)).addScaledVector(radial,-sin(angle)).normalize();
     p.copy(b.centre).addScaledVector(lift,radius);
     ship.bank+=(-.1*ship.speed/(b.r*.134)-ship.bank)*rate(dt,4.6)
   }else{
     let free=Infinity;
     wanted.subVectors(b.centre,p).normalize();
     const remaining=max(0,d-orbitRadius);
     // Bank toward a tangent before the orbital handoff. Keep either
     // bearing when entering manually from the far side of a body.
     if(ship.locked){
       radial.subVectors(p,b.centre).normalize();
       side.crossVectors(up,radial);
       if(side.lengthSq()<.0001)side.set(1,0,0);
       const steer=smooth(1-remaining/(.85*b.r));
       wanted.addScaledVector(side.normalize(),2.24*steer).normalize();
     }
     // Steer around the limb of the nearest obstructing body. Include
     // the full braking distance, even with the throttle pinned.
     let obstruction=Infinity;
     for(const body of bodies){
       radial.subVectors(p,body.centre);
       const range=radial.length();
       free=min(free,range-body.r);
       if(!ship.locked||body===b)continue;
       const radius=body.r*(body.index===sun?1.43:1.16);
       const along=-radial.dot(wanted);
       if(along<0||along>d||along>obstruction||range*range-along*along>radius*radius)continue;
       if(range>radius*1.86+ship.speed*.6)continue;
       obstruction=along;radial.normalize();
       wanted.addScaledVector(radial,along/range);
       if(wanted.lengthSq()<.001)wanted.crossVectors(abs(radial.y)>.98?side.set(1,0,0):up,radial);
       wanted.normalize().addScaledVector(radial,.26).normalize()
     }
     if(ship.locked){
       turn.setFromUnitVectors(forward,wanted);turn.slerp(zero,exp(-dt*4.6));
       forward.applyQuaternion(turn).normalize()
     }else{
       // No world-up snap when the pilot takes over in a polar orbit.
       forward.applyAxisAngle(lift,-bank);
       side.crossVectors(forward,lift).normalize();
       forward.applyAxisAngle(side,tilt).normalize();
       lift.crossVectors(side,forward).normalize()
     }
     const turnRate=ship.locked?side.crossVectors(forward,lift).dot(wanted)*2.5:bank/max(.001,dt);
     ship.bank+=(-clamp(turnRate,-1,1)*.51-ship.bank)*rate(dt,5.7);
     if(ship.locked){
       normal.subVectors(p,b.centre).normalize();
       lift.lerp(radial.copy(up).lerp(normal,smooth(1-remaining/(.73*b.r))).normalize(),rate(dt,5)).normalize()
     }
     const align=ship.locked?clamp((forward.dot(wanted)-.2)*1.25,0,1):1;
     const trust=ship.locked?min(cruiseSpeed(d,boost),remaining*1.47+b.r*.184,free*2.28+477):boost?min(26800,1220+free*2.49):657;
     const top=braking?0:trust*align;
     ship.speed+=(top-ship.speed)*rate(dt,ship.speed>top?6.7:2.3);
     if(ship.locked)ship.speed=min(ship.speed,remaining*2.45+b.r*.35,free*2.3+720);
     // A fast grazing pass can have both ends of the step in open space.
     // Truncate to first contact so the impact angle is measured on entry.
     let step=dt*ship.speed;
     if(!ship.locked)for(const body of bodies){
       const radius=body.r+(body.index===sun?body.r*.055:13);
       radial.subVectors(body.centre,p);
       const along=radial.dot(forward);
       if(along<=0||along>step+radius)continue;
       const inside=radius*radius-radial.lengthSq()+along*along;
       if(inside<=0)continue;
       const distance=along-sqrt(inside);
       if(distance>=0)step=min(step,distance+.0001)
     }
     p.addScaledVector(forward,step);
     // During a 180 degree redirect at a small moon, velocity can still
     // point into the departure limb for a fraction of a second.
     if(ship.locked)for(const body of bodies){
       const floor=body.r*(body.index===sun?1.33:1.06);
       radial.subVectors(p,body.centre);
       if(radial.lengthSq()>=floor*floor)continue;
       radial.normalize();
       p.copy(body.centre).addScaledVector(radial,floor);
       if(forward.dot(radial)<0){
         forward.projectOnPlane(radial).addScaledVector(radial,.23).normalize();
         ship.speed*=.67
       }
     }
     if(ship.locked&&p.distanceTo(b.centre)<orbitRadius+max(7,b.r*.032))capture(ship.course)
   }
   let nearest,range=Infinity;
   for(const body of bodies){
     const altitude=p.distanceTo(body.centre)-body.r;
     if(altitude<range){nearest=body;range=altitude}
   }
   const star=p.length()-sunBody.r;
   ship.heat=smooth(1-star/(sunBody.r*.586));
   if(!ship.locked&&star<sunBody.r*.419)ship.warning='Solar heat  ·  Turn away';
   if(star<=sunBody.r*.055){ship.loss='Burned up in the Sun';return}
   ship.nearest=nearest.index;ship.range=max(0,p.distanceTo(b.centre)-b.r);
   if(!ship.locked&&nearest.index!==sun){
     radial.subVectors(p,nearest.centre).normalize();
     const closing=max(0,-forward.dot(radial));
     if(closing*ship.speed>69&&range<max(104,ship.speed*closing*1.56))ship.warning='Impact  ·  Brake or pull up';
     if(range<13){
       p.copy(nearest.centre).addScaledVector(radial,13.1);
       const effect=impactSpeed(ship.speed,closing,false);
       if(effect==='crash'){
         ship.loss=nearest.ground||nearest.index<=earth?'Impact on '+nearest.name:'Lost in the clouds of '+nearest.name;
         return
       }
       if(effect==='capture')capture(nearest.index);
       else{
         forward.reflect(radial);ship.speed*=.52;
         if(touch<=0)api.foley('bodywork',.85);touch=.71
       }
     }
   }
   const fast=ship.speed>2320;
   if(fast!==charging){charging=fast;api.foley(fast?'windup':'pressure',.6)}
   // Cross Saturn's ring plane, including on an inclined orbit.
   const saturn=bodies[8-earth];
   if(ring<=0&&ringCrossing(saturn,before,p)){
     api.foley('ringIce',.84);ring=1.44
   }
   ship.ring=ring>1.12;
   const skim=ringNearMiss(saturn,saturnTilt,p,ship.speed);
   if(skim.near&&nearCool<=0){
     nearCool=.52;ship.nearMiss=skim;
     api.foley('flyby',.38+.42*skim.intensity,skim.side*.68)
   }else if(skim.inGap&&gapCool<=0&&skim.intensity>0&&ship.speed>120){
     gapCool=2.8;ship.inRingGap=true;
     api.foley('survey',.52)
   }
   ship.sight=ship.locked?null:findPlanet(bodies,p,forward,.036,ship.sight);
   ship.near=nearest.name;
   ship.detail=(ship.mode==='orbit'?'Altitude ':'')+rangeText(ship.range)+'  ·  '+rangeText(ship.speed)+'/s'
 }
 return Object.assign(ship,{target,update,startPass})
}

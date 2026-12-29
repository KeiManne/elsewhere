import {alongLine,platform,stops} from './tramLine.js';
import {road} from './swanston.js';

const {min,max,PI,sin,cos,sqrt}=Math;
const ease=x=>{const v=max(0,min(1,x));return v*v*(3-2*v)};
const mix=(a,b,t)=>a+(b-a)*t;
const aim=(a,b,t)=>a+Math.atan2(sin(b-a),cos(b-a))*t;

export function tramRide(api,service,p){
 const skip=document.createElement('button'),cut=document.createElement('div');
 skip.type='button';skip.className='express';skip.hidden=cut.hidden=true;cut.className='passing-tram';
 api.hud.append(skip,cut);
 let car,phase,stop,boarding,alight,change,age,calling=false,look=0,tilt=0,bob=0,speed=0;
 let request=null,clock=0,wave=0,heard=null,driver=null,close=0;
 const key=t=>'km.tram.wave.'+t.s;
 // The same exchange is voiced by each driver, first at the window and
 // later over the cabin speaker. Stop announcements already have unique text.
 const reply=(t,line)=>api.speak('Driver',line,null,null,t===car,'',0,t.s>0?'Flinders / '+line:line);
 // Only a driver who actually stopped for you can answer. Someone
 // standing beside a platform can still board with their usual button.
 function heldUp(yaw){
   if(car||request||api.speaking||wave||yaw==null)return;
   return service.fleet.find(t=>{
     const gap=(p.z-t.z)*t.s;
     return !t.waved&&!t.wait&&t.speed<.1&&Math.abs(p.x-t.x)<1.842&&gap>7.96&&gap<11.64&&cos(yaw)*t.s>.45
   })
 }
 function wavePast(t){
   t.waved=true;t.ringing=true;
   if(!api.reduced){wave=1.16;t.wave=2.21;driver=t}
   const again=api.storage.getItem(key(t));
   api.storage.setItem(key(t),'waved');
   reply(t,again?'Still on rails, mate.':'Yeah, righto. I’ll just chuck a left.')
 }
 function onKey(e){
   if(e.code==='Escape'&&(phase==='wait'||phase==='platform')){
     e.preventDefault?.();
     clear();
     api.note('Boarding cancelled.',1.4)
   }
 }
 function clear(){
   globalThis.removeEventListener?.('keydown',onKey);
   if(api.speaker==='Driver')api.stopVoice();
   if(car){car.requestStop=false;car.pull=0}
   car=phase=change=null;request=heard=driver=null;wave=close=0;
   skip.hidden=cut.hidden=true;api.hud.classList.remove('riding')
 }
 function flash(run){
   if(request)return;
   if(api.reduced||!api.motion.amount){run();return}
   request=run;clock=0;cut.hidden=false
 }
 function moveTo(j,short){
   const gap=short?0:3.6;
   car.z=platform(j,car.s)-gap*car.s;
   car.at=j;car.wait=short?6.4:0;car.hold=0;car.held=false;car.courtesy=0;car.lean=0;
   car.speed=sqrt(gap*2.716);car.called=false;car.open=0;
   car.pull=0;car.ringing=!short
 }
 const speak=line=>api.speak('Driver',line,null,null,true);
 function aboard(){
   globalThis.removeEventListener?.('keydown',onKey);
   phase='ride';age=0;calling=false;
   if(api.storage.getItem(key(car))==='waved')heard=reply(car,'Much prefer you on this side of the windscreen.');
   else if(!api.reduced)speak(car.s<0?'Righto. Hold tight, please.':'Hold tight, please.');
   skip.hidden=false;
   skip.textContent='Skip to '+stops[alight].name
 }
 function ride(){
   stop=alongLine(p);
   if(!stop||car)return;
   api.clear();
   if(document.pointerLockElement)document.exitPointerLock?.();
   car=service.fleet.find(t=>t.s===stop.s);boarding=stop.j;
   alight=car.s<0?2:0;look=tilt=speed=bob=age=0;
   api.hud.classList.add('riding');
   phase='wait';
   globalThis.addEventListener?.('keydown',onKey);
   const held=car.at===boarding&&car.hold>.35&&Math.abs(stop.z-car.z)<.5;
   if(held&&!api.reduced&&api.motion.amount){
     // Keep the doors held open for a sprinter who just caught the tram.
     car.hold=max(car.hold,3.05);
     api.note('Tram doors open.',1.6);
     phase='platform';return
   }
   api.note('Tram arriving.',2.2);
   flash(()=>{
     // The player has chosen to wait for a service. Keep an arriving
     // tram if it has time to board. Otherwise cut to the next arrival.
     const d=(stop.z-car.z)*car.s;
     const instant=api.reduced||!api.motion.amount;
     if(car.at!==boarding||d>12||d<0||car.wait>0&&car.wait<3.1&&!held||instant)moveTo(boarding,instant);
     phase='platform'
   })
 }
 function next(){
   if(!car||request||phase!=='ride')return;
   if(available()){
     alight=1;car.requestStop=true;car.pull=api.reduced?.504:.82;
     if(api.reduced)car.ringing=true;
     skip.textContent='Skip to Town Hall';
     api.note('Stopping at Town Hall.',1.85);
     return
   }
 }
 function available(){return boarding!==1&&car.at===1&&!car.wait&&alight!==1}
 skip.onclick=()=>{
   if(phase!=='ride'||request)return;
   if(api.speaker==='Driver')api.stopVoice();
   skip.hidden=true;
   flash(()=>{
     moveTo(alight,true);calling=true;
     look=tilt=0;phase='out';age=0
   })
 };
 function call(){
   if(car.at===1){
     speak(car.s<0?'Town Hall next. Give the bell a pull if you’re getting off.':'Town Hall next.')
   }else{
     speak(car.s<0?'Little Bourke Street. See that red gate on your right? That’s Chinatown.':'Flinders Street Station. Mind the step.')
   }
 }
 function update(dt,time,input){
   wave=max(0,wave-dt);
   if(driver){
     if(input.x||input.z||input.jump||input.lookX||input.lookY||api.speaker!=='Driver'||driver.wave===0)
       driver=null
     else close=min(1,close+dt*1.56)
   }
   if(!driver)close=max(0,close-dt*2.51);
   if(heard?.()){
     api.storage.setItem(key(car),'aboard');heard=null
   }
   if(!cut.hidden){
     clock+=dt;
     cut.style.opacity=min(1,min(clock,.496-clock)/.184);
     if(clock>=.213&&request){const fn=request;request=null;fn()}
     if(clock>=.496)cut.hidden=true
   }
   if(!car||phase==='wait')return;
   age+=dt;
   const dir=car.s;
   if(phase==='platform'&&car.open>.902){
     phase='in';age=0
   }
   if(phase==='in'&&(age>=1.15||api.reduced||!api.motion.amount))aboard();
   if(phase==='ride'){
     look-=input.lookX*.0049;tilt=max(-.883,min(1.127,tilt-input.lookY*.0036));
     const end=car.at===alight;
     if(car.at!==boarding&&!car.wait){
       const distance=(platform(car.at,dir)-car.z)*dir;
       if(change!==car.at){change=car.at;calling=false}
       if(!calling&&distance<(car.at===1?139:54)){
         call();calling=true
       }
     }
     if(end&&car.open>.91){
       car.requestStop=false;skip.hidden=true;phase='out';age=0;
       look=Math.atan2(sin(look),cos(look))
     }
   }
   const approach=phase==='platform',out=phase==='out';
   const t=approach?0:phase==='in'?ease(age/1.15):out?1-ease((age-.537)/1.626):1;
   const ground=out?platform(alight,dir):stop.z;
   const board=dir<0?-PI/2:PI/2;
   const across=dir<0?-1.226:PI-1.226;
   const roll=car.speed/car.cruise;
   const motion=api.motion.amount*(api.reduced?0:1);
   const step=sin(t*PI*5)*sin(t*PI)*.052;
   const kick=dt?max(-1,min(1,(car.speed-speed)/dt*.52)):0;
   bob+=(kick-bob)*(1-Math.exp(-dt*3.36));speed=car.speed;
   const travel=motion*t,trim=car.trim||0;
   const lean=travel*(.009*sin(car.z*.371)*roll+.032*bob);
   const pan=approach?.762*ease((Math.abs(car.z-ground)-2.21)/12):0;
   const target=alight===2?0:PI;
   const inside=across+look;
   // Turn towards the open door before crossing the step. Blending a
   // moving target here used to reverse the long way around on a free look.
   const toDoor=aim(inside,-board,ease(age/.979));
   const gaze=out?aim(toDoor,target,ease((age-1.348)/.905)):aim(board-pan,inside,t);
   const y=mix(.266,.781,ease((t-.277)/.483));
   p.set(dir*mix(4.26,2.041,t)+lean,road+y,mix(ground,car.z-dir*.804,t));
   const finished=out&&(age>=2.253||!motion);
   if(finished){
     const next=alight;clear();api.clear();
     p.set(dir*4.289,road+.266,platform(next,dir));
     return {done:true,yaw:target,pitch:-.057}
   }
   return {yaw:gaze,pitch:mix(out?-.057:-.087,tilt-.026,t)+travel*trim,y:p.y+1.589-t*.172+motion*step+travel*((car.heave||0)-.804*trim),roll:lean*.32}
 }
 function prompt(yaw){
   if(car)return phase==='ride'&&available()&&!request?'Pull cord for Town Hall':'';
   if(heldUp(yaw))return 'Wave the tram around';
   const stop=alongLine(p);
   return stop?'Ride to '+(stop.s<0?'Chinatown':'Flinders Street'):''
 }
 function use(yaw){
   if(car)return next();
   const stopped=heldUp(yaw);
   if(stopped)wavePast(stopped);else ride()
 }
 // Keep the original view underneath the close-up. The first input
 // releases it and subsequent movement is never steered back to the tram.
 let azimuth=0,tiltUp=0;
 function frame(camera,fp){
   const blend=ease(close)*api.motion.amount;
   if(!blend||!fp||api.reduced)return 0;
   if(driver){
     const x=p.x-driver.x,z=p.z-driver.z-driver.s*6.62;
     azimuth=Math.atan2(x,z);
     tiltUp=Math.atan2(road+2.15-camera.position.y,Math.hypot(x,z))
   }
   camera.rotation.y=aim(camera.rotation.y,azimuth,blend);
   camera.rotation.x=mix(camera.rotation.x,tiltUp,blend);
   return blend
 }
 return {flash,express:skip.onclick,use,prompt,clear,update,frame,get car(){return car},
   get gesture(){return ease((1.16-wave)*3.8)*ease(wave*2.8)},
   dispose(){clear();skip.remove();cut.remove()}}
}

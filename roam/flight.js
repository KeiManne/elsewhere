import {lens} from './graphics.js';
import {blueBasin,surveyIce} from './blueBasin.js';
import {lunarTurn,entry as lunarEntry} from './lunarTurn.js';
import {iceRun} from './iceRun.js';
import {mailFleet} from './mailFleet.js';
import {cloudDeck} from './cloudDeck.js';
import {bodies,stationSite,surfaceSun,orbitalSun,landingFrame} from './sky.js';
import {glider} from './wings.js';

const {cos,sin,abs,min,max,exp,round,atan2,asin,PI}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const approach=(dt,rate)=>1-exp(-dt*rate);

// Keep the skiff, camera, sky and lights in the same scene from takeoff to re-entry.
// Translation is in world space. Only the orbital distances are compressed for play.
export function flight(T,scene,camera,api,area,skiff,player,onLand){
 const V=(...a)=>new T.Vector3(...a);
 const planets=[...bodies,stationSite].map(b=>({...b,centre:V(b.x,b.y,b.z)}));
 const station=planets[3],hold=station.r+40;
 const home=planets[2],up=V(0,1,0),origin=V(),entry=V(),p=V(),forward=V(),lift=V(),away=V(),right=V(),wanted=V(),look=V();
 const zero=V(),identity=new T.Quaternion(),eye=new T.PerspectiveCamera(),matrix=new T.Matrix4(),q=new T.Quaternion();
 const vacuumSun=V(...orbitalSun).normalize();
 const chase=new T.Quaternion(),bearing=V(),ceiling=V(),normal=V();
 const sky=area.sky.material.uniforms,fill=scene.children.find(o=>o.isHemisphereLight);
 const landing={atlas:{albedo:sky.albedo,relief:sky.relief}};
 const sand=fill.groundColor.clone(),zenith=fill.color.clone(),strength=fill.intensity;
 const warm=area.sun.color.clone(),white=new T.Color(0xfff3db),cool=new T.Color(0x89aeef);
 const albedo=new T.Color(),ink=new T.Color(0x343758),sunset=new T.Color(0xff9c51);
 const thickness=scene.fog.density,air=scene.fog.color.clone();
 // Draw a second copy of the same sky between the vehicle and the terrain
 // while climbing through the cloud deck. The station stays above it.
 const canopy=new T.Mesh(area.sky.geometry,new T.ShaderMaterial({
   vertexShader:area.sky.material.vertexShader,fragmentShader:area.sky.material.fragmentShader,
   uniforms:{...sky,aerial:{value:0},foreground:{value:true}},side:T.BackSide,transparent:true,depthWrite:false,
 }));
 canopy.frustumCulled=false;canopy.renderOrder=-90;canopy.visible=false;area.sky.add(canopy);
 const clouds=cloudDeck(T,scene,sky.lightAxis),fleet=mailFleet(T,scene,sky.lightAxis);
 const wings=glider(T,skiff,camera);
 const tailDust=skiff.root.getObjectByProperty('isPoints',true);
 const stream=particles(T,scene);
 const where=api.root.querySelector('#where');
 const launch=document.createElement('button'),hud=document.createElement('div');
 launch.id='launch';launch.title=api.mobile()?'Take off or return to Sirocco':'Take off or return to Sirocco (T)';
 launch.innerHTML=api.icons.rocket+'<span>Fly to the moons</span><kbd>T</kbd>';
 hud.className='flight';hud.hidden=true;api.hud.appendChild(hud);
 hud.innerHTML='<div class="readings"><small></small><strong></strong><output></output></div><div class="aim"></div><button class="reverse">Look back <kbd>V</kbd></button>';
 const title=hud.querySelector('strong'),status=hud.querySelector('small'),readout=hud.querySelector('output'),aim=hud.querySelector('.aim');
 const view=hud.querySelector('.reverse');
 let descent=null,pullout=0,rear=false,stern=false,cut=false,recoil=0,inShadow=false;
 const pullOffset=V(),pullView=new T.Quaternion();
 let chaseDistance=0;
 function reverse(){
   rear=!rear;cut=true;pullout=0;
   view.firstChild.data=rear?'Look ahead ':'Look back ';
   view.setAttribute('aria-pressed',String(rear));
   api.root.querySelector('#world').focus({preventScroll:true})
 }
 view.onclick=()=>command('view');
 let mode='',selected=0,phase=0,travel=0,cruise=0,bank=0,locked=true,speed=0,high=false;
 let load=0,previous=0,contact=0,twilight=0,downwash=false;
 const hidden=[];
 // Hide the terrain beyond the visible atmosphere. Remember each object's state
 // so a daytime landing never reveals a hidden creature or beacon.
 function above(value){
   if(high===value)return;
   high=value;
   if(high){
     for(const object of scene.children){
       if(object.isLight||object===stream||object===area.sky||object===area.station||object===skiff.root||!object.visible)continue;
       hidden.push(object);object.visible=false
     }
   }else{
     for(const object of hidden)object.visible=true;
     hidden.length=0
   }
   if(mode)where.textContent=high?'Space':'Sirocco'
 }
 function light(space,h){
   // The same altitude drives the colour of the sky, the reflected light
   // and the moment the solar disc clears the limb, in either direction.
   const reveal=smooth((h-40)/36),glare=twilight*reveal*(1-space);
   sky.ascent.value=space<1?h:0;
   area.space.value=space;
   // From the house the sun is just below the local horizon. Keep the
   // glint on that bearing as the horizon falls away, in either direction.
   const axis=sky.lightAxis.value.set(...surfaceSun).normalize();
   axis.y-=(axis.y+.315)*twilight*smooth(h/35);
   axis.normalize().lerp(vacuumSun,space).normalize();
   canopy.visible=space<1&&h>16;
   canopy.material.uniforms.aerial.value=smooth((h-16)/53);
   scene.fog.density=thickness*(1-space);
   scene.fog.color.copy(air).lerp(sunset,glare*.46);
   let light=1;
   albedo.copy(ink);
   for(const body of planets){
     if(body===station)continue;
     normal.copy(body.centre).sub(p);
     const along=normal.dot(axis),dist=normal.length();
     if(along>0){
       const clearance=Math.sqrt(max(0,dist*dist-along*along))-body.r;
       light=min(light,smooth((clearance+32)/64))
     }
     const reflected=clamp((body.r/dist)**2*(.38-.62*along/dist),0,1);
     albedo.lerp(body===home?sunset:body===planets[0]?white:cool,reflected)
   }
   const shadow=space===1?fleet.shade(p,travel):0;
   if(shadow>.7&&!inShadow){
     inShadow=true;api.foley('postRun',.83,rear?.32:-.32)
   }else if(shadow<.04)inShadow=false;
   light*=1-shadow;
   fill.color.copy(zenith).lerp(cool,space);
   fill.groundColor.copy(sand).lerp(albedo,space);
   fill.intensity=strength*(1-space)+.87*space;
   area.sun.intensity=(3.85-3.08*twilight)*(1-space)+3.8*glare+space*(.13+4.81*light);
   area.sun.color.copy(warm).lerp(sunset,glare).lerp(white,space);
   area.sun.target.position.copy(p);
   area.sun.position.copy(p).addScaledVector(axis,76)
 }
 let ice=null,departFor=null,lastH=0,brake=0,emerge=0,flare=0,entryLean=0;
 const orbitView=[];
 let survey=null,site=null,iceUpload;
 function mapIce(){
   survey??=surveyIce(T);
   const part=survey.next();
   if(part.done)site=blueBasin(T,scene,skiff.root,part.value)
 }
 // Cross the cloud in orbit. Only switch the fog, lights and reflection
 // once the camera is inside it. A pull-up can happen between any steps.
 function prepareIce(renderer,light){
   if(!site||iceUpload===null)return;
   try{
     iceUpload??=site.prepare(renderer,camera,light);
     if(iceUpload.next().done)iceUpload=null
   }catch(error){
     // The shelf is still complete and can draw normally on touchdown.
     iceUpload=null;console.warn('Vesper preparation skipped',error)
   }
 }
 function clearSurvey(){
   iceUpload?.return();
   if(site){
     if(iceUpload!==undefined)api.afterLink(site.dispose);
     else site.dispose()
   }
   site=survey=null;iceUpload=undefined
 }
 function landIce(){
   if(rear)reverse();
   brake=0;
   orbitView.length=0;
   for(const child of scene.children)if(child.visible&&child!==skiff.root){
     orbitView.push(child);child.visible=false
   }
   area.space.value=0;
   view.hidden=true;aim.hidden=true;where.textContent='Ice shelf';
   while(!site)mapIce();
   site.mount();speed=0;ice=iceRun(T,camera,api,skiff,wings,clouds,readout,status,site);
   site=null;clearSurvey()
 }
 function leaveIce(){
   if(!ice)return;
   ice.dispose();ice=null;emerge=1;
   for(const child of orbitView)child.visible=true;
   orbitView.length=0;
   view.hidden=false;area.space.value=1;api.buttons('dunes');
   const dest=departFor;departFor=null;
   if(dest!==null)target(dest);
   label();cut=true
 }
 const nextMoon=()=>selected===0||selected===3?1:0;
 function label(){
   const back=selected===2;
   launch.querySelector('span').textContent=mode?'Return home':'Fly to the moons';
   launch.hidden=back&&!!mode;
   if(!mode)return;
   where.textContent=mode==='orbit'?'Low orbit':high?'Space':'Sirocco';
   title.textContent=planets[selected].name;
   api.vehicle('Fly to '+planets[nextMoon()].name,'W boost  ·  S brake  ·  A D steer  ·  Drag to turn');
   api.prompt(selected===3?'Fly to Alba':!locked?'Resume course':mode==='orbit'&&selected===1?'Land on Vesper':mode==='orbit'&&!selected&&api.has('coordinates')?'Land on Alba':'');
   status.textContent=mode==='hold'?'Holding position':mode==='orbit'?'In orbit':mode==='down'?'Descending':mode==='up'?'Launching':locked?(api.mobile()?'Autopilot  ·  Drag to steer':'Autopilot'):'Free flight'
 }
 function begin(yaw,index=0){
   if(mode)return;
   area.loadLunarAtlas();area.station.userData.loadSurface();
   chaseDistance=0;pullout=0;stern=false;
   cut=false;inShadow=false;lastH=flare=entryLean=0;
   api.discardNext();api.markers.hidden=true;
   origin.copy(player);origin.y=area.ground(origin.x,origin.z);
   entry.copy(origin);entry.y+=181;
   p.copy(player);selected=index;phase=travel=speed=bank=cruise=recoil=load=previous=contact=0;
   twilight=sky.twilight.value;air.copy(scene.fog.color);downwash=false;
   forward.set(-sin(yaw),0,-cos(yaw));lift.copy(up);
   chase.setFromRotationMatrix(matrix.lookAt(zero,forward,lift));
   locked=true;mode='up';hud.hidden=false;
   api.root.classList.add('airborne');api.beep(83,.95);api.beep(131,1.2);
   api.note('');
   label()
 }
 function finish(){
   descent=null;view.hidden=false;
   leaveIce();brake=emerge=0;clearSurvey();api.discardNext();
   if(rear)reverse();
   stream.visible=false;above(false);area.station.visible=true;
   p.copy(origin);light(0,0);clouds(0,0,origin,0,p);fleet.hide();
   wings(0,0,0);hud.hidden=true;launch.hidden=false;
   api.markers.hidden=false;api.root.classList.remove('airborne');
   mode='';speed=emerge=0;
   api.prompt('');where.textContent='Sirocco';label();onLand()
 }
 function park(){
   if(rear)reverse();
   const shadow=area.sun.shadow;
   shadow.map?.dispose();shadow.map=null;
   launch.hidden=true;api.root.classList.remove('airborne');api.markers.hidden=false
 }
 function departAlba(){
   const frame=landingFrame(T);
   // Convert the last point on the local climb into the orbital sky. Keep
   // the original Sirocco entry point, even after a long walk on Alba.
   p.set(8.6,118,98.2).applyMatrix3(frame.axes).add(frame.origin);
   forward.set(0,.38,1).normalize().applyMatrix3(frame.axes);
   lift.set(0,1,0).applyMatrix3(frame.axes);
   chase.setFromRotationMatrix(matrix.lookAt(zero,forward,lift));
   speed=previous=131;cruise=.83;load=bank=0;cut=true;
   api.root.classList.add('airborne');api.markers.hidden=true;
   target(2)
 }
 function target(i){
   if(descent){
     descent=null;view.hidden=false;
     pullOffset.copy(camera.position).sub(p);pullView.copy(camera.quaternion);pullout=1;
     lift.copy(p).sub(planets[0].centre).normalize();
     forward.set(0,0,-1).applyQuaternion(skiff.root.quaternion).projectOnPlane(lift);
     if(forward.lengthSq()<.01)forward.crossVectors(abs(lift.y)>.99?right.set(1,0,0):up,lift);
     forward.normalize();
     chase.copy(skiff.root.quaternion);
     bank=0;speed=previous=98;label()
   }
   if(brake){emerge=max(emerge,smooth((brake-.37)/.62));brake=0;view.hidden=false;label()}
   if(ice){
     if(i===1){departFor=null;ice.returnToIce()}
     else{departFor=i;ice.leave()}
     return
   }
   if(!mode||mode==='down'&&i===2)return;
   if(i!==1||!api.reduced)clearSurvey();
   if(i!==0&&selected===0)api.discardNext();
   if(mode==='up'&&i===2)mode='down';
   else if(mode==='down'&&i!==2)mode='up';
   else if(mode==='orbit'&&i===selected)return;
   else if(mode!=='up'&&mode!=='down')mode='flight';
   locked=true;selected=i;api.beep(350+i*90,.26);label()
 }
 function command(cmd){
   if(ice){
     if(cmd==='switch')target(0);
     if(cmd==='exit'||cmd==='launch')target(2);
     if(cmd==='use'||cmd==='primary'){
       if(ice.climbing)departFor=null;
       ice.use()
     }
     return
   }
   if(cmd==='view'&&!brake&&!descent)reverse();
   if(cmd==='switch')target(nextMoon());
   if(cmd==='launch'||cmd==='exit')target(2);
   if(cmd==='use'||cmd==='primary'){
     if(mode==='orbit'&&selected===1){
       if(brake){target(1);return}
       if(api.reduced){landIce();return}
       if(rear)reverse();
       brake=.001;view.hidden=true;api.prompt('Pull up');api.note('');status.textContent='Descending';api.foley('cloud')
     }
     else if(selected===3)target(0);
     else if(!selected&&mode==='orbit'&&api.has('coordinates')){
       if(descent){target(0);return}
       if(api.reduced||!api.motion.amount){api.cross('moon',landing);return}
       if(rear)reverse();
       // Reverse changes the control immediately. The last rendered eye
       // can still be over the nose when the pilot asks to land.
       if(stern){
         q.setFromAxisAngle(ceiling,Math.PI);
         camera.position.sub(p).applyQuaternion(q).add(p);
         camera.quaternion.premultiply(q);stern=false
       }
       pullout=0;
       descent=lunarTurn(T,planets[0],skiff.root,camera,speed,forward);
       view.hidden=true;stream.visible=false;aim.hidden=true;
       api.prompt('Pull up');api.note('');api.foley('windup');status.textContent='Approaching';
       readout.textContent='8°19′ S  31°12′ E'
     }
     else target(selected)
   }
 }
 function move(dt,input){
   const b=planets[selected],goal=selected===2?entry:b.centre;
   const d=p.distanceTo(goal),gap=selected===2?d:d-b.r;
   const tilt=(Number(input.jump)-Number(input.crouch))*dt;
   const steer=input.x*dt*1.39+input.lookX*.0036;
   const pitch=tilt-input.lookY*.0035;
   if(!brake&&locked&&(abs(steer)>.0003||abs(pitch)>.0003)){
     locked=false;mode='flight';label()
   }
   if(mode==='hold')return;
   if(mode==='orbit'){
     // Parallel transport along a great circle. Looking down a little keeps
     // the crater field and its approaching horizon in the same shot.
     const radius=b.r*(1.17-.127*smooth(brake));
     const r=radius+(p.distanceTo(b.centre)-radius)*exp(-dt*(brake?7:3));
     speed+=(b.r*(input.z<0?.036:input.z>0||input.boost?.31:.143)-speed)*approach(dt,2);
     away.copy(p).sub(b.centre).normalize();
     right.crossVectors(forward,away).normalize();
     forward.crossVectors(away,right).normalize();
     const a=dt*speed/r;
     lift.copy(away).multiplyScalar(cos(a)).addScaledVector(forward,sin(a));
     forward.multiplyScalar(cos(a)).addScaledVector(away,-sin(a)).normalize();
     p.copy(b.centre).addScaledVector(lift,r);
     bank+=(-.093*speed/(b.r*.143)-bank)*approach(dt,3);
     return
   }
   if(locked){
     wanted.copy(goal).sub(p).normalize();
     if(b===station&&d<hold+.25){
       speed=0;mode='hold';label();return
     }
     if(selected<2&&gap<b.r*.17+8){
       mode='orbit';lift.copy(p).sub(goal).normalize();
       forward.crossVectors(up,lift);
       if(forward.lengthSq()<.001)forward.set(1,0,0);
       forward.normalize();
       api.discover(b.key,!selected&&api.has('coordinates')?'You can land at 8°19′ S  31°12′ E.':!selected?(api.post.ready?'Your landing coordinates are waiting at Keith’s house.':'Collect four stamps and check the mail at Keith’s house before you land.'):'You’ve collected a piece of blue basalt from Vesper.');
       api.beep(522,.6);label();return
     }
     if(selected===2&&d<16){if(rear)reverse();mode='down';phase=1;entry.copy(p);label();return}
     if(selected<2&&gap<b.r*.55){
       away.copy(p).sub(goal).normalize();
       right.crossVectors(up,away).normalize();
       wanted.addScaledVector(right,2.9*smooth((.55-gap/b.r)/.38)).normalize()
     }
     // Steer around a body only when it obstructs the route to the goal.
     for(const other of planets){
       if(other===b&&b!==home)continue;
       away.copy(p).sub(other.centre);
       const range=away.length(),radius=other===station?station.airspace+68:other.r*1.15;
       away.normalize();
       const inward=-wanted.dot(away);
       if(inward>0&&range*inward<d&&range<radius*1.9&&range*Math.sqrt(max(0,1-inward*inward))<radius){
         wanted.addScaledVector(away,inward);
         if(wanted.lengthSq()<.01)wanted.crossVectors(up,away);
         if(wanted.lengthSq()<.001)wanted.set(1,0,0);
         wanted.normalize().addScaledVector(away,.36).normalize()
       }
     }
     // A quaternion follows even an exact reversal without collapsing to zero.
     q.setFromUnitVectors(forward,wanted);
     q.slerp(identity,exp(-dt*3.45));forward.applyQuaternion(q).normalize();
   }else{
     forward.applyAxisAngle(up,-steer);
     right.crossVectors(forward,up).normalize();
     forward.applyAxisAngle(right,clamp(pitch,-1.48-asin(clamp(forward.y,-1,1)),1.48-asin(clamp(forward.y,-1,1)))).normalize()
   }
   const turn=locked?right.crossVectors(forward,up).dot(wanted)*2.1:steer/max(.01,dt);
   bank+=(-clamp(turn,-1,1)*.43-bank)*approach(dt,5);
   const approachMoon=locked&&selected<2?smooth((.42-gap/b.r)/.246):0;
   normal.copy(p).sub(goal).normalize();
   lift.lerp(away.copy(up).lerp(normal,approachMoon).normalize(),approach(dt,5)).normalize();
   const gas=input.z<0?0:input.boost||input.z>0?634:359;
   // Ease to a stand-off outside the hull. Boost cannot skip the patrol warning.
   const limit=b===station?.7*max(0,d-hold)+1.2*max(0,d-station.airspace)
     :selected===2?max(45,d*1.69):max(87,(gap-b.r*.17)*1.2);
   const top=locked?min(gas,limit):gas;
   speed+=(top-speed)*approach(dt,speed>top?4.2:1.64);
   if(locked&&b===station)speed=min(speed,limit);
   const before=p.distanceTo(station.centre);
   const align=locked?clamp(forward.dot(wanted),.12,1):1;
   p.addScaledVector(forward,dt*speed*align);
   // The free flight envelope stops just above each sphere.
   for(const body of planets){
     const dist=p.distanceTo(body.centre);
     // A course change from inside the patrol should steer out without teleporting.
     const floor=body===station?(locked&&b!==station?max(hold,min(before,station.airspace+10)):hold)
       :body.r+(body===home?140:35);
     if(dist<floor){
       p.sub(body.centre).normalize().multiplyScalar(floor).add(body.centre);
       if(!locked){
         const closing=max(0,-forward.dot(away.copy(p).sub(body.centre).normalize()));
         const shock=closing*speed/634;
         if(shock>.11&&contact<=0){api.foley('bodywork',shock*.84);contact=.72}
         recoil=max(recoil,shock);
         speed*=Math.sqrt(max(0,1-closing*closing))
       }
     }
   }
 }
 function orbitViewpoint(){
   // The planets are painted on the sky and don't write to the depth buffer.
   fleet.update(travel,camera,high);
   // Hide the physical station when a body sits between it and the camera.
   area.station.visible=true;
   if(high){
     look.copy(station.centre).sub(camera.position);
     const distance=look.length();look.normalize();
     for(const body of planets){
       if(body===station)continue;
       away.copy(body.centre).sub(camera.position);
       const along=away.dot(look);
       if(along>0&&along<distance&&away.lengthSq()-along*along<body.r*body.r){
         area.station.visible=false;break
       }
     }
   }
 }
 function update(dt,t,input){
   if(descent){
     travel+=dt;
     const progress=descent(dt,p,api.motion.speed*api.motion.amount);
     light(1,0);
     const roll=bank+(lunarEntry.bank-bank)*progress;
     skiff.update(dt,t,16,0);wings(t,1,1,roll,-.35);
     orbitViewpoint();
     if(progress===1){descent=null;view.hidden=false;api.cross('moon',{...landing,approach:true})}
     return
   }
   if(brake>0&&(brake+=dt/1.62)>=1)landIce();
   if(ice){
     if(!ice.update(dt,t,input))return;
     leaveIce()
   }
   travel+=dt;contact-=dt;
   const stage=mode==='up'||mode==='down';
   const rising=mode==='up';
   if(stage){
     // Reversing a launch changes the direction of the same path. Neither
     // the sun nor the skiff jumps if a course changes mid-descent.
     phase=clamp(phase+(rising?dt:-dt)/3.05,0,1);
     p.lerpVectors(origin,entry,phase*phase);
     speed=2*phase*entry.distanceTo(origin)/3.05;
     wanted.copy(planets[selected===2?0:selected].centre).sub(p).normalize();
     if(!rising)wanted.lerp(normal.set(0,0,-1),1-smooth(phase/.46)).normalize();
     if(rising){
       q.setFromUnitVectors(forward,wanted);
       q.slerp(identity,exp(-dt*2.4));forward.applyQuaternion(q).normalize()
     }else forward.copy(wanted);
     lift.lerp(up,approach(dt,3)).normalize();
     bank*=exp(-dt*4);
     if(phase===0&&!rising){finish();return}
     if(phase===1&&rising){
       mode='flight';label()
     }
   }else{move(dt,input);fleet.clear(p,travel)}
   const h=p.y-origin.y;
   const space=stage?smooth((h-38)/126):1;
   above(space>=.995);
   if(!high)area.update(dt,t,p,true,api.reduced);
   light(space,h);
   emerge=max(0,emerge-dt*1.34);
   const vapour=Math.max(emerge,smooth((brake-.37)/.62));
   const shade=vapour?clouds(dt,t,p,0,p,1,0,vapour):clouds(dt,travel,origin,stage?h:0,p,0,twilight);
   area.sun.intensity*=1-.82*shade;
   fill.intensity*=1-.18*shade;
   if(stage&&((rising&&h>=34&&lastH<34)||(!rising&&h<118&&lastH>=118)))api.foley('cloud',rising?.68:1);
   lastH=h;
   if(stage&&downwash!==(h>.44)){
     downwash=h>.44;
     if(!api.reduced)area.press(origin.x,origin.z,t,downwash?.77:1.12);
     api.foley('sand',downwash?.96:1.37)
   }
   skiff.root.position.copy(p);skiff.root.visible=true;
   const arc=mode==='orbit'?1:locked&&selected<2?smooth((1.45-p.distanceTo(planets[selected].centre)/planets[selected].r)/.28):0;
   cruise+=(arc-cruise)*approach(dt,2.8);
   right.crossVectors(forward,lift).normalize();
   const localUp=away.crossVectors(right,forward).normalize();
   // Turn the engines into the approach before settling over the pad.
   // A reversal can be nearly 180 degrees. Limit the rate even when the
   // desired orientation flips in a single tick at orbital capture.
   if(!stage&&locked&&selected===2&&p.distanceTo(entry)<215)
     matrix.lookAt(zero,bearing.copy(planets[0].centre).sub(p).normalize(),up);
   else matrix.lookAt(zero,forward,localUp);
   q.setFromRotationMatrix(matrix);
   const turnLimit=dt*(api.motion.amount?2.16:1.75)/max(.00001,chase.angleTo(q));
   chase.slerp(q,min(turnLimit,approach(dt,api.motion.amount?9/api.motion.amount:17)));
   load+=(clamp((speed-previous)/max(.001,dt*520),-1,1)-load)*approach(dt,7);
   previous=speed;
   skiff.root.quaternion.copy(chase);skiff.root.rotateZ(bank*.84);
   const power=clamp(speed/530,0,1);
   skiff.update(dt,t,4+power*22,-bank);
   if(tailDust)tailDust.visible=false;
   stream.visible=!!api.motion.speed&&space>.9&&speed>92;
   if(stream.visible){
     stream.position.copy(p);stream.material.uniforms.velocity.value.copy(forward).multiplyScalar(speed)
   }
   wings(api.reduced?0:t,stage?smooth(h/21):1,power,bank,load,stage?h:0);
   // A visual chase spring is independent of steering. During orbit the radial
   // vector replaces world-up so a complete lap has no pole discontinuity.
   const reach=lens(camera.aspect,8.35,max(11.2,6.48/camera.aspect));
   const {amount,impacts,speed:stretch}=api.motion;
   recoil*=exp(-dt*9);
   chaseDistance=chaseDistance?chaseDistance+(reach-chaseDistance)*approach(dt,4):reach;
   const distance=chaseDistance+(power*1.21+load*.34)*stretch-recoil*impacts*.82;
   bearing.set(0,0,-1).applyQuaternion(chase);
   ceiling.set(0,1,0).applyQuaternion(chase);
   const climb=stage?smooth(h/38)*(1-smooth((h-105)/76)):0;
   // Keep the disc clear of the left wing on desktop and the flight
   // instruments that move up beside the horizon on narrow screens.
   if(!rear&&twilight&&stage){
     const angle=.432-.521*smooth((camera.aspect-.48)/.86);
     bearing.applyAxisAngle(ceiling,climb*twilight*angle)
   }
   entryLean+=((stage&&!rising?1:0)-entryLean)*approach(dt,6);
   flare+=(brake-flare)*approach(dt,8);
   const entryBank=climb*entryLean*amount;
   if(entryBank){
     bearing.applyAxisAngle(ceiling,.19*entryBank);
     ceiling.applyAxisAngle(bearing,-.052*entryBank)
   }
   const height=2.86+entryBank*4.6+1.8*flare+3.7*cruise+climb*1.81+load*.28*amount;
   look.copy(bearing).multiplyScalar(rear?-distance:distance).addScaledVector(ceiling,-height);
   eye.position.copy(p).sub(look);
   eye.up.copy(ceiling);eye.lookAt(wanted.copy(p).addScaledVector(ceiling,2.46));
   // Dampen the orientation rather than the position. Following the last
   // absolute position puts a fast skiff a full frame ahead of the camera.
   const joined=smooth((travel-.39)/.26);
   if(travel<.65&&amount&&!cut)camera.position.lerp(eye.position,max(joined,approach(dt,10)));
   else camera.position.copy(eye.position);
   eye.rotateZ(bank*.13*amount);
   if(travel<.65&&amount&&!cut)camera.quaternion.slerp(eye.quaternion,max(joined,approach(dt,9/amount)));
   else camera.quaternion.copy(eye.quaternion);
   if(pullout>0){
     pullout=max(0,pullout-dt/.53);
     camera.position.lerp(look.copy(p).add(pullOffset),smooth(pullout));
     camera.quaternion.slerp(pullView,smooth(pullout))
   }
   stern=rear;cut=false;
   const fov=lens(camera.aspect)+stretch*power*8;
   if(abs(camera.fov-fov)>.03){camera.fov+=(fov-camera.fov)*approach(dt,4);camera.updateProjectionMatrix()}
   orbitViewpoint();
   const b=planets[selected];
   const range=selected===2?p.distanceTo(origin):p.distanceTo(b.centre)-b.r;
   // Orbital space is compressed. Only the local tangent frame reports
   // metres to the landing pad.
   // Build the landing site's terrain over the final approach. The job
   // can be cancelled at any point without releasing the active sky.
   if(!selected&&locked&&range<1260&&api.has('coordinates'))api.prepare?.('moon',landing);
   else if(!selected&&!locked&&range>1400)api.discardNext();
   // Reduced motion cuts straight to descent. Use the inbound flight
   // only, so taking off doesn't immediately build the same shelf again.
   const inbound=api.reduced&&selected===1&&locked&&!emerge&&range<750&&(mode==='flight'||survey);
   if(!site&&(brake||inbound))mapIce();
   else if(survey&&!brake&&(!locked||range>900||!api.reduced))clearSurvey();
   const detail=brake||emerge?'Crossing the cloud deck':mode==='orbit'?round(speed)+' m/s':
     (stage?'Altitude '+round(h):round(max(0,range)))+' m   ·   '+round(speed)+' m/s';
   if(readout.textContent!==detail)readout.textContent=detail;
   aim.hidden=locked||rear;
   if(!locked&&!rear){
     camera.updateMatrixWorld();
     const point=wanted.copy(selected===2?entry:b.centre).project(camera);
     aim.style.left=50+clamp(50*point.x*(point.z>1?-1:1),-42,42)+'%';
     aim.style.top=50-clamp(50*point.y*(point.z>1?-1:1),-31,31)+'%'
   }
 }
 return {begin,update,command,target,finish,park,departAlba,button:launch,
   get onIce(){return !!ice?.outside},get motorSpeed(){return ice?ice.thrust:min(30,speed*.08)},get active(){return !!mode},get outside(){return !locked&&p.length()>8180},
   intercept(){stream.visible=false},get position(){return p},get escortedAway(){return locked&&selected!==3},
   get speed(){return speed},get targetIndex(){return departFor??selected},
   prepareIce,dispose(){clearSurvey();ice?.dispose();launch.remove();if(mode){api.root.classList.remove('airborne');api.markers.hidden=false}}}
}

// A repeating volume of ice grains in fixed world coordinates. Each mark spans
// a short exposure in the direction of travel, so a turn moves the vanishing point.
function particles(T,scene){
 const g=new T.BufferGeometry(),pairs=[];
 for(let i=0;i<650;i++){
   const x=220*((i*.754878)%1-.5),y=220*((i*.56984)%1-.5),z=110*Math.sin(i*33.5);
   pairs.push(x,y,z,x,y,z)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pairs,3));
 const stream=new T.LineSegments(g,new T.ShaderMaterial({
   uniforms:{velocity:{value:new T.Vector3()}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform vec3 velocity;varying float fade;
     void main(){
       vec3 p=mod(position-cameraPosition+110.,220.)-110.;
       float end=mod(float(gl_VertexID),2.);
       float d=length(p);
       fade=(1.-end)*(1.-smoothstep(39.,104.,d))*smoothstep(8.,24.,d)*smoothstep(91.,345.,length(velocity));
       gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p-.010*end*velocity,1.);
     }`,
   fragmentShader:'varying float fade; void main(){gl_FragColor=vec4(.89,.84,.70,fade*.65);}'
 }));
 stream.frustumCulled=false;stream.visible=false;scene.add(stream);
 return stream
}

import {entryHeight,entryPitch} from './entryPath.js';
import {landingSite} from './solarGround.js';
import {solarSky} from './solarSky.js';
import {routes} from './flyby.js';
import {solarPilot,findPlanet} from './solarPilot.js';
import {earth,sun,neighbours,impactSpeed,courseNote,rangeText} from './ephemeris.js';
import {starChart,earthPorts} from './starChart.js';
import {knockout} from './knockout.js';
import {fetchPlates} from './streetPlate.js';
import solarMap from './surfaces/sol.webp';
import {lens} from './graphics.js';
import {blueBasin,surveyIce} from './blueBasin.js';
import {lunarTurn,entry as lunarEntry} from './lunarTurn.js';
import {iceRun} from './iceRun.js';
import {mailFleet} from './mailFleet.js';
import {cloudDeck} from './cloudDeck.js';
import {bodies,stationSite,surfaceSun,orbitalSun,landingFrame} from './sky.js';
import {detectDeepSpaceTarget} from './spaceComet.js';
import {plateHull} from './airframe.js';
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
 const skyward=fill.position.clone();
 const radiance=[0x5ba7f8,0xb9aeae,0xd17e50,0xe79761,0xfde2b1,0x53ebbc,0x4a8dfb,0x847672,0xe5b65e].map(v=>new T.Color(v));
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
 plateHull(T,scene,wings.paint,'wing');
 const stream=particles(T,scene);
 const plasma=entryPlasma(T,skiff.root);
 const where=api.root.querySelector('#where');
 const launch=document.createElement('button'),hud=document.createElement('div');
 launch.id='launch';launch.title=api.mobile()?'Take off or return to Arrakis':'Take off or return to Arrakis (T)';
 launch.innerHTML=api.icons.rocket+'<span>Take off</span><kbd>T</kbd>';
 hud.className='flight';hud.hidden=true;api.hud.appendChild(hud);
 hud.innerHTML='<div class="exposure"></div><button class="chart-key">'+api.icons.orbit+' Star chart <kbd>Tab</kbd></button><div class="warning" hidden></div><div class="readings"><small></small><strong></strong><output></output></div><div class="aim"></div><button class="reverse">Look back <kbd>V</kbd></button>';
 const title=hud.querySelector('strong'),status=hud.querySelector('small'),readout=hud.querySelector('output'),aim=hud.querySelector('.aim');
 const view=hud.querySelector('.reverse');
 let descent=null,pullout=0,rear=false,stern=false,cut=false,recoil=0,inShadow=false;
 const pullOffset=V(),pullView=new T.Quaternion();
 let chaseDistance=0;
 function reverse(){
   rear=!rear;cut=true;pullout=0;
   view.firstChild.data=rear?'Look ahead ':'Look back ';
   view.setAttribute('aria-pressed',String(rear));
   if(deep&&!deep.locked)reticle();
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
   if(mode)where.textContent=high?'Space':'Arrakis'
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
   const approachStar=space===1?smooth((8400-p.distanceTo(localStar))/2100):0;
   if(approachStar)axis.lerp(normal.subVectors(localStar,p).normalize(),approachStar).normalize();
   if(sky.starSize)sky.starSize.value=.027+approachStar*(min(.99,300/p.distanceTo(localStar))-.027);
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
   fill.position.copy(skyward);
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
 function prepareLanding(renderer,light){
   if(jump&&!jump.crossed&&!jump.warmed&&jump.i>=earth&&stars&&!stars.sky.visible&&jump.t<.45&&light?.firstFigure){
     try{
       jump.warm??=light.firstFigure(renderer,camera,stars.sky);
       if(jump.warm.next().done){jump.warm=null;jump.warmed=true}
     }catch(error){
       jump.warm=null;jump.warmed=true;console.warn('Solar sky preparation skipped',error)
     }
     return
   }
   if(transfer&&basin)return basin.prepare(renderer,camera,light);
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
   chart.hidden=view.hidden=true;aim.hidden=true;where.textContent='Ice shelf';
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
 let deep=null,stars=null,jump=null,pending=-1,loss=null,surveying=0,groundRun=null,transfer=null;
 let spotId='',spotAge=0,ringFlash=0,ringSlalom=0;
 const spotScratch={x:0,y:0,z:0};
 const haven=V(),arrivalView=V(),arrivalUp=V();
 const planetsFar=neighbours.map(b=>({...b,centre:V(b.x,b.y,b.z)}));
 const localStar=vacuumSun.clone().multiplyScalar(10500);
 const chart=hud.querySelector('.chart-key'),warning=hud.querySelector('.warning'),flareScreen=hud.querySelector('.exposure');
 chart.onclick=()=>command('chart');
 const selectedBody=()=>planetsFar[deep.course-earth];
 let nextAlarm=0;
 function caution(text,exposure=0){
   if(!text)nextAlarm=0;
   else if(!(deep?deep.locked:locked)&&travel>=nextAlarm){
     // A double caution comes through the panel. The hull contracts
     // between warnings, faster as the shield approaches its limit.
     if(exposure>0){
       api.foley('shield',exposure);
       nextAlarm=travel+1.52-1.02*exposure
     }else{
       api.foley('pullUp');nextAlarm=travel+.58
     }
   }
   if(warning.textContent!==text)warning.textContent=text;
   warning.hidden=!text
 }
 function reticle(){
   const subject=!rear&&deep.sight;
   const cross=subject&&subject!==selectedBody();
   title.textContent=(subject||selectedBody()).name;
   aim.classList.toggle('sighted',!!subject);
   api.prompt(cross?'Fly to '+subject.name:'Resume course')
 }
 function deepLabel(){
   const b=selectedBody(),index=deep.course;
   const orbit=deep.mode==='orbit',done=api.has('sol-'+b.key);
   launch.hidden=false;view.hidden=false;chart.hidden=false;
   launch.querySelector('span').textContent='Return home';
   where.textContent='Solar system';title.textContent=b.name;aim.hidden=true;
   aim.classList.remove('sighted');
   api.vehicle('Fly to '+(index===earth||index===12?'the ':'')+neighbours[(index-earth+1)%neighbours.length].name,'W cruise  ·  S brake  ·  Drag to steer  ·  Click a planet to fly there');
   if(deep.pass){
     status.textContent=deep.pass.label;
     api.vehicle('Fly to '+neighbours[index-earth+1].name,'A D bank  ·  W speed up  ·  S slow down');
     api.prompt('Pull out');return
   }
   api.prompt(!deep.locked?'Resume course':!orbit?'':surveying?'Stop scan':index===earth?'Land on Earth':
     b.ground?'Land on '+b.name:routes[b.key]?routes[b.key][0]:index===sun&&done?'Dive into Sun':!done?'Scan '+b.name:'Star chart');
   status.textContent=surveying?'Scanning':orbit?'In orbit':deep.locked?'Autopilot':'Free flight'
 }
 function openChart(){
   if(ice||descent||brake||jump||transfer||loss||groundRun)return;
   starChart(api,deep?.course??(pending>=0?pending:selected),target)
 }
 function crossSky(index,fromEarth=false){
   if(rear)reverse();
   if(jump?.warm){jump.warm.return();jump.warm=null}
   api.discardNext();clearSurvey();
   if(index>=earth){
     haven.copy(p);arrivalView.copy(forward);arrivalUp.copy(lift);
     if(fromEarth){
       haven.copy(entry).addScaledVector(up,185);
       above(true);clouds(0,0,origin,0,p);wings(0,1,1);scene.fog.density=0;
       arrivalView.subVectors(origin,haven).normalize();arrivalUp.set(0,0,-1)
     }
     area.sky.visible=area.station.visible=canopy.visible=false;
     fleet.hide();
     stars??=solarSky(T,scene,area);
     stars.sky.visible=true;
     if(index===earth||index===earth+1)stars.refine();
     deep=solarPilot(T,planetsFar,p,forward,lift,index,api,fromEarth);
     speed=previous=deep.speed;mode='flight';sky.ascent.value=0;area.space.value=1;
     deepLabel()
   }else{
     stars?.dispose();stars=deep=null;
     area.sky.visible=area.station.visible=true;
     p.copy(haven);forward.copy(arrivalView);lift.copy(arrivalUp);
     speed=previous=176;mode='flight';
     const crossing=jump;jump=null;target(index);jump=crossing
   }
   chase.setFromRotationMatrix(matrix.lookAt(zero,forward,lift));
   cut=true;chaseDistance=pullout=0;bank=cruise=0;
   travel=max(travel,.8);api.foley('cloud',.91)
 }
 function enterSystem(i){
   if(mode==='up'||mode==='down'){
     if(mode==='down')target(0);
     pending=i;title.textContent=neighbours[i-earth].name;
     return
   }
   if(descent||brake)target(selected);
   if(deep&&i>=earth){if(i===earth||i===earth+1)stars.refine();api.note('');deep.target(i);deepLabel();api.foley('switch');return}
   if(i>=earth){
     fetchPlates([solarMap]);
     if(!stars){
       stars=solarSky(T,scene,area);
       stars.sky.visible=false;
       if(i===earth||i===earth+1)stars.refine()
     }
   }
   jump={i,t:0,crossed:false,warm:null,warmed:false};
   api.clear();api.discardNext();api.note('');api.prompt('');
   api.foley('windup',.9);chart.hidden=view.hidden=true;caution('');
   status.textContent='Jumping to';title.textContent=i>=earth?neighbours[i-earth].name:planets[i].name;
   readout.textContent='';aim.hidden=true
 }
 function transit(dt){
   jump.t+=dt/(api.reduced?.47:1.76);
   const fraction=jump.t;
   const flash=smooth((fraction-.11)/.38)*(1-smooth((fraction-.57)/.43));
   if(fraction>=.51&&!jump.crossed){
     jump.crossed=true;crossSky(jump.i)
   }
   if(fraction>=1){
     jump=null;flareScreen.style.background='';chart.hidden=view.hidden=false;label();return
   }
   const color=api.reduced?'#101322':'#eef6ff';
   flareScreen.style.background=api.reduced?color:'radial-gradient(ellipse,#ffffff 1%,#d6e8fe 19%,#8db2ff 46%,#4866c1 74%,#1c265c)';
   flareScreen.style.opacity=String(flash);
   if(!api.reduced&&api.motion.speed){
     camera.fov=lens(camera.aspect)+flash*24;camera.updateProjectionMatrix();
     stream.visible=true;stream.position.copy(p);
     stream.material.uniforms.velocity.value.copy(forward).multiplyScalar(480+flash*5400)
   }
 }
 function showImpact(){return !api.reduced&&api.motion.amount>0&&!!api.motion.impacts}
 function crash(reason){
   if(loss)return;
   stream.visible=false;warning.hidden=true;flareScreen.style.opacity='0';
   api.foley('bodywork',1);api.prompt('');api.note('');
   loss=knockout(api,reason);
   loss.reason=reason;loss.age=0;loss.moving=showImpact();
   wings.hit(0,loss.moving);loss.update(0)
 }
 function heat(intensity,kind='solar'){
   wings.heat(travel,intensity,showImpact());
   plasma.update(travel,intensity,kind,!!api.reduced);
   if(intensity>.001){
     const tint=kind==='venus'?'radial-gradient(ellipse,transparent 14%,#e8a22999 64%,#ffc43b 96%)'
       :kind==='earth'?'radial-gradient(ellipse,transparent 14%,#f5732ca6 60%,#ffd38a 96%)'
       :kind==='mars'?'radial-gradient(ellipse,transparent 18%,#d95f3c88 64%,#f58c56 96%)'
       :kind==='saturn'?'radial-gradient(ellipse,transparent 24%,#5ecbff52 68%,#a4ecff 96%)'
       :'radial-gradient(ellipse,transparent 12%,#f65a16a1 62%,#fc791b 96%)';
     flareScreen.style.background=tint
   }else flareScreen.style.background='';
   flareScreen.style.opacity=String(api.reduced?intensity*.45:intensity)
 }
 function deepLight(){
   sky.lightAxis.value.copy(p).normalize().negate();
   let direct=1;
   const axis=sky.lightAxis.value;
   for(const body of planetsFar){
     if(body.index===sun)continue;
     normal.subVectors(body.centre,p);
     const along=normal.dot(axis);
     if(along>0&&along<p.length()){
       const gap=Math.sqrt(max(0,normal.lengthSq()-along*along))-body.r;
       direct=min(direct,smooth(.5+gap/(body.r*.116)))
     }
   }
   // Orient the bounce towards the actual limb. A cloud deck fills the
   // underside of the wings on the day side, then goes dark in eclipse.
   const body=planetsFar[deep.nearest-earth];
   let bounce=0;
   fill.color.copy(cool);fill.groundColor.copy(ink);
   fill.position.copy(skyward);
   if(body&&body.index!==sun){
     normal.subVectors(p,body.centre);
     const size=body.r/normal.length();
     normal.normalize();
     bounce=smooth((size-.24)/.72)*smooth((axis.dot(normal)+.28)/1.11);
     if(size>.24){
       fill.position.copy(normal);
       fill.groundColor.lerp(radiance[body.index-earth],.82*bounce);
       if(body.key==='uranus'&&deep.pass)fill.color.lerp(radiance[5],.5*bounce)
     }
   }
   fill.intensity=1.12+bounce*.9;
   area.sun.intensity=.29+direct*clamp(5.38*Math.sqrt(36000/p.length()),2.3,9.4);
   area.sun.target.position.copy(p);area.sun.position.copy(p).addScaledVector(axis,76);
   area.sun.color.copy(white).lerp(sunset,deep.heat);
   const skyWarp=!api.reduced&&api.motion.speed?clamp((speed-1000)/6000,0,1):0;
   stars.tick(travel,forward,skyWarp,p)
 }
 function steerDeep(dt,input){
   const before=deep.locked,pass=deep.pass,sight=deep.sight;deep.update(dt,input);
   if(deep.loss){crash(deep.loss);return}
   const b=selectedBody();
   if(before!==deep.locked||deep.entry){
     surveying=0;ringSlalom=0;deepLabel();
     if(deep.entry){
       api.remember('orbit-'+b.key);if(!pass)api.note(courseNote(b,api),3.8)
     }
   }
   if(!deep.locked&&(before||sight!==deep.sight))reticle();
   speed=deep.speed;bank=deep.bank;
   ringFlash=max(0,ringFlash-dt*2.4);
   if(deep.ring)recoil=max(recoil,.11);
   if(deep.nearMiss){
     recoil=max(recoil,.19*deep.nearMiss.intensity);
     ringFlash=max(ringFlash,.52+.42*deep.nearMiss.intensity);
     ringSlalom++;
     if(deep.pass&&ringSlalom%3===0)api.note('Close pass through the ice. '+ringSlalom+' clean dodges.',2.1)
   }
   if(deep.inRingGap)api.note('Clean through the Cassini gap.',2.5);
   // Rare deep-space comet & Earth-to-Saturn mail-convoy beacon spotting/scanning.
   let spotted=null;
   if(!deep.pass&&!surveying){
     spotted=detectDeepSpaceTarget(p,forward,travel,spotScratch);
     if(spotted&&!api.has?.(spotted.id)){
       if(spotId!==spotted.id){spotId=spotted.id;spotAge=0}
       spotAge+=dt*(spotted.close?1.65:1);
       if(spotAge>=1.15){
         api.remember?.(spotted.id);api.foley(spotted.cue,.82);
         api.note(spotted.log,4.4);spotId='';spotAge=0
       }
     }else{spotId='';spotAge=0}
   }else{spotId='';spotAge=0}
   if(deep.pass){
     if(pass.gust>0){
       api.foley('buffet',pass.gust,pass.bank);recoil=max(recoil,.29*pass.gust)
     }
     if(!pass.reached){
       const prefix=ringFlash>.2?'Close pass, ':'';
       readout.textContent=prefix+round(pass.distance).toLocaleString('en-US')+' km to signal'
     }else{
       if(!pass.reported){
         pass.reported=true;api.remember('sol-'+b.key);
         api.foley('survey');api.note(b.key==='jupiter'?'The whole sky turned red. Still '+round(deep.range)+' km above the storm.':b.log,3.4)
       }
       readout.textContent=ringFlash>.2?'Close pass, '+deep.detail:deep.detail
     }
   }else if(surveying){
     surveying+=dt;readout.textContent=Math.round(min(1,surveying/2)*100)+'%  ·  Receiving signal';
     if(surveying>=2){
       surveying=0;api.remember('sol-'+b.key);api.foley('survey');
       api.note(b.log,4);deepLabel()
     }
   }else{
     const sighted=!rear&&deep.sight&&deep.sight!==b;
     const scanning=spotted&&!api.has?.(spotted.id)&&spotAge>.08;
     const value=scanning?spotted.name+' '+Math.round(min(1,spotAge/1.15)*100)+'%'
       :sighted?rangeText(p.distanceTo(deep.sight.centre)-deep.sight.r)+'  ·  '+rangeText(speed)+'/s':deep.detail;
     if(value!==readout.textContent)readout.textContent=value;
     const state=scanning?'Tracking signal':deep.mode==='orbit'?'In orbit':deep.mode==='climb'?'Pulling up':!deep.locked?'Free flight':input.z<-.24?'Braking':speed>2320?'Cruising':'Approaching';
     if(status.textContent!==state)status.textContent=state
   }
   caution(deep.warning,deep.heat);
   // Subtle atmospheric entry plasma shimmer when skimming Earth, Venus or Saturn's rings.
   const nearBody=planetsFar[deep.nearest-earth];
   const altRatio=nearBody?(p.distanceTo(nearBody.centre)-nearBody.r)/nearBody.r:9;
   let shimmer=deep.heat,kind='solar';
   if(shimmer<=.02&&nearBody){
     if(nearBody.key==='venus'&&altRatio<.32){shimmer=smooth((.32-altRatio)/.32)*.36;kind='venus'}
     else if(nearBody.key==='earth'&&altRatio<.24){shimmer=smooth((.24-altRatio)/.24)*.28;kind='earth'}
     else if(nearBody.key==='saturn'&&ringFlash>.02){shimmer=ringFlash*.42;kind='saturn'}
   }
   heat(shimmer,kind);deepLight()
 }
 let basin=null,clearing=0;
 function beginLanding(site){
   if(rear)reverse();
   const b=selectedBody();
   const radial=V().subVectors(p,b.centre),start=radial.length();
   radial.normalize();
   const axis=V().crossVectors(radial,forward).normalize();
   transfer={site,age:0,radial,axis,start,from:camera.position.clone(),view:camera.quaternion.clone(),frame:chase.clone()};
   if(b.ground)basin=landingSite(T,api,b,radial,forward);
   else api.reserve(site);
   api.clear();api.foley('windup',.6);api.note('');api.prompt('Pull up');
   api.buttons('boarding');api.vehicle('','');status.textContent='Descending';
   aim.hidden=chart.hidden=view.hidden=launch.hidden=true;
   stream.visible=false;caution('');heat(0)
 }
 function cover(alpha){
   flareScreen.style.background=alpha>0?(api.reduced?'#111824':'#d9e0dd'):'';
   flareScreen.style.opacity=String(alpha)
 }
 function restoreOrbit(){
   if(transfer)chase.copy(transfer.frame);
   transfer=null;groundRun?.dispose();basin?.dispose();groundRun=basin=null;
   api.buttons('dunes');api.clear();api.note('');
   cut=true;cruise=1;bank=0;speed=previous=deep.speed;
   deepLabel();deepLight();cover(0)
 }
 function surfaceStep(dt,t,input){
   travel+=dt;
   if(groundRun){
     const away=groundRun.update(dt,t,input);
     stars.tick(travel,forward,0,p);
     cover(groundRun.cover);
     if(away){
       const next=departFor;departFor=null;
       if(away.forward){
         lift.copy(away.lift);forward.copy(away.forward);
         const body=selectedBody();
         p.copy(body.centre).addScaledVector(lift,body.r+away.height);
         deep.speed=away.speed;deep.bank=0;load=0;
         chase.setFromRotationMatrix(matrix.lookAt(zero,forward,lift))
       }
       restoreOrbit();
       if(!away.forward){clearing=.52;cover(1)}
       if(next!=null)target(next);
       return !!away.forward
     }
     return
   }
   const leg=transfer;
   if(leg.opening)return;
   const b=selectedBody();
   leg.age+=dt;
   basin?.build();
   const u=min(1,leg.age/(api.reduced?.36:b.ground?2.56:3.4));
   const v=smooth(u),d=leg.start-(leg.start-b.r-(basin?entryHeight*.001:4))*v;
   const dir=normal.copy(leg.radial).applyAxisAngle(leg.axis,.86*u);
   const tangent=bearing.crossVectors(leg.axis,dir);
   if(basin)basin.path(u,dir,tangent);
   const angle=(basin?entryPitch:.625)*v;
   look.copy(tangent).multiplyScalar(cos(angle)).addScaledVector(dir,-sin(angle));
   chase.setFromRotationMatrix(matrix.lookAt(zero,look,dir));
   const ship=skiff.root;
   ship.position.copy(b.centre).addScaledVector(dir,d);
   ship.quaternion.copy(leg.frame).slerp(chase,smooth(u/.46));
   ship.rotateZ(.21*sin(2*PI*u)*api.motion.amount);
   skiff.update(dt,t,19,.21*sin(2*PI*u));wings(t,1,.71);
   area.sun.target.position.copy(ship.position);area.sun.position.copy(ship.position).addScaledVector(sky.lightAxis.value,76);
   eye.position.copy(ship.position).addScaledVector(look,-lens(camera.aspect,9.3,14.3)).addScaledVector(dir,3.8);
   eye.up.copy(dir);eye.lookAt(wanted.copy(ship.position).addScaledVector(dir,1.57));
   const blend=smooth(u/.37);
   camera.position.copy(ship.position).add(away.subVectors(leg.from,p)).lerp(eye.position,blend);
   camera.quaternion.copy(leg.view).slerp(eye.quaternion,blend);
   if(basin){
     // Prime the same light and camera settings that the wings will see
     // when the simulation changes from orbital kilometres to metres.
     basin.light(area,fill,v,dir);
     stars.tick(travel,forward,0,p);
     camera.fov+=(lens(camera.aspect)-camera.fov)*v;camera.updateProjectionMatrix()
   }
   readout.textContent='Altitude '+(d-b.r<1?round((d-b.r)*1000)+' m':round(d-b.r)+' km');
   const atmosphere=b.index===earth||b.key==='mars'||b.key==='venus';
   if(!leg.crossed&&u>.51){leg.crossed=true;api.foley(atmosphere?'cloud':'pressure',.68)}
   if(api.reduced||!basin&&u>.77)cover(smooth((u-(api.reduced?0:.77))/(api.reduced?1:.23)));
   else if(atmosphere)heat(sin(PI*v)*(b.key==='venus'?.82:.73),b.key);
   if(u<1)return;
   if(!basin){
     leg.opening=true;api.prompt('');api.camp.earthVisit=true;
     api.go(leg.site,()=>{delete api.camp.earthVisit;restoreOrbit()});
     return
   }
   fill.position.copy(skyward);
   groundRun=basin.enter(scene,camera,area,fill,skiff,wings,stars,readout,status);
   heat(0);groundRun.update(0,t,input);
   where.textContent=b.name;title.textContent=groundRun.site.name;
   launch.querySelector('span').textContent=api.mobile()?'Orbit':'Return to orbit';launch.hidden=false;
   chase.copy(leg.frame);transfer=null;api.prompt(api.reduced?'':'Pull up')
 }
 function solarCommand(cmd,tap){
   if(cmd==='view')reverse();
   if(cmd==='switch')target(earth+(deep.course-earth+1)%neighbours.length);
   if(cmd==='launch'||cmd==='exit')target(2);
   if(cmd!=='use'&&cmd!=='primary')return;
   if(tap&&!deep.pass&&!surveying){
     camera.updateMatrixWorld();
     const ray=away.set(tap.x,tap.y,.5).unproject(camera).sub(camera.position).normalize();
     const hit=findPlanet(planetsFar,camera.position,ray,tap.radius*2/camera.projectionMatrix.elements[5]);
     if(hit&&hit!==selectedBody()){
       if(rear)reverse();
       api.clear();target(hit.index);return
     }
   }
   if(deep.pass||!deep.locked){
     const i=!rear&&!tap&&deep.sight?deep.sight.index:deep.course;
     api.clear();target(i);return
   }
   if(deep.mode!=='orbit')return;
   const b=selectedBody();
   if(surveying){surveying=0;deepLabel();return}
   if(deep.course===earth){earthPorts(api,site=>beginLanding(site));return}
   if(b.ground){beginLanding(b.key);return}
   if(routes[b.key]){
     if(rear)reverse();
     api.clear();api.note('');api.foley('latch',.54);
     deep.startPass();deepLabel();return
   }
   if(api.has('sol-'+b.key)){
     if(deep.course!==sun){openChart();return}
     if(cmd==='primary')return;
     forward.copy(p).normalize().negate();
     lift.copy(up);if(abs(forward.y)>.96)lift.set(0,0,1);
     deep.locked=false;deep.mode='flight';deep.speed=2892;deepLabel();api.note('Steer away or resume course to pull out.',3);return
   }
   surveying=.001;api.foley('latch',.42);deepLabel()
 }
 function pointer(here,manual){
   aim.hidden=!manual||rear;
   if(!aim.hidden){
     camera.updateMatrixWorld();
     // A distant planet can be past the far clipping plane and still
     // visible in the sky. Project its bearing, not its orbital distance.
     const point=wanted.copy(here).applyMatrix4(camera.matrixWorldInverse);
     const lens=camera.projectionMatrix.elements;
     const depth=max(.001,-point.z);
     aim.style.left=50+clamp(50*lens[0]*point.x/depth,-42,42)+'%';
     aim.style.top=50-clamp(50*lens[5]*point.y/depth,-31,31)+'%'
   }
 }
 const nextMoon=()=>selected===0||selected===3?1:0;
 function label(){
   if(deep){deepLabel();return}
   chart.hidden=!!ice||!!brake||!!descent;
   const back=selected===2;
   launch.querySelector('span').textContent=mode?'Return home':'Take off';
   launch.hidden=back&&!!mode;
   if(!mode)return;
   where.textContent=mode==='orbit'?'Low orbit':high?'Space':'Arrakis';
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
   pending=index>=earth?index:-1;
   p.copy(player);selected=index>=earth?0:index;phase=travel=speed=bank=cruise=recoil=load=previous=contact=0;
   twilight=sky.twilight.value;air.copy(scene.fog.color);downwash=false;
   forward.set(-sin(yaw),0,-cos(yaw));lift.copy(up);
   chase.setFromRotationMatrix(matrix.lookAt(zero,forward,lift));
   locked=true;mode='up';hud.hidden=false;
   api.root.classList.add('airborne');
   api.note('');
   label();if(pending>=earth)title.textContent=neighbours[pending-earth].name
 }
 function finish(){
   jump?.warm?.return();
   stars?.dispose();stars=deep=null;
   area.sky.visible=true;heat(0);caution('');jump=transfer=null;surveying=0;pending=-1;
   groundRun?.dispose();basin?.dispose();groundRun=basin=null;clearing=0;
   descent=null;view.hidden=false;
   leaveIce();brake=emerge=0;clearSurvey();api.discardNext();
   if(rear)reverse();
   stream.visible=false;above(false);area.station.visible=true;
   p.copy(origin);light(0,0);clouds(0,0,origin,0,p);fleet.hide();
   wings.reset();wings(0,0,0);hud.hidden=true;launch.hidden=false;
   api.markers.hidden=false;api.root.classList.remove('airborne');
   mode='';speed=emerge=0;
   api.prompt('');where.textContent='Arrakis';label();onLand()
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
   if(loss||transfer?.opening)return;
   if(transfer)restoreOrbit();
   if(groundRun){departFor=i;groundRun.leave();return}
   if(jump){
     const swapped=jump.crossed;jump.warm?.return();jump=null;chart.hidden=view.hidden=false;heat(0);
     if(!swapped){
       if(!deep&&stars){stars.dispose();stars=null}
       api.foley('switch');label()
     }
   }
   pending=-1;surveying=0;
   if(i>=earth&&ice){departFor=i;ice.leave();return}
   if(i>=earth||deep){enterSystem(i);return}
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
   locked=true;selected=i;api.foley('compass');label()
 }
 function command(cmd,tap){
   if(loss)return;
   if(transfer){
     if(!transfer.opening&&['use','launch','exit'].includes(cmd)){restoreOrbit();api.foley('switch')}
     return
   }
   if(cmd==='chart'){openChart();return}
   if(jump){if(cmd==='exit'||cmd==='launch')target(2);return}
   if(groundRun){groundRun.command(cmd);return}
   if(deep){solarCommand(cmd,tap);return}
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
       brake=.001;chart.hidden=view.hidden=true;api.prompt('Pull up');api.note('');status.textContent='Descending';api.foley('cloud')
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
       chart.hidden=view.hidden=true;stream.visible=false;aim.hidden=true;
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
       api.foley(selected?'rock':'survey');label();return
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
   const boost=input.boost||input.z>.24;
   const gas=input.z<-.24?0:boost?1580:locked?587:369;
   // Ease to a stand-off outside the hull. Boost cannot skip the patrol warning.
   const limit=b===station?.7*max(0,d-hold)+1.2*max(0,d-station.airspace)
     :selected===2?max(45,d*1.69):max(87,(gap-b.r*.17)*1.2);
   const top=locked?min(gas,limit):gas;
   speed+=(top-speed)*approach(dt,speed>top?4.2:1.64);
   if(locked)speed=min(speed,b===station?limit:limit*1.36);
   if(!locked&&p.distanceTo(localStar)<333){crash('Burned up in the local sun');return}
   const before=p.distanceTo(station.centre);
   const align=locked?clamp(forward.dot(wanted),.12,1):1;
   p.addScaledVector(forward,dt*speed*align);
   // A low, controlled approach catches the edge of the atmosphere.
   // A grazing hit costs speed. A fast, head-on approach is terminal.
   const solarDistance=p.distanceTo(localStar);
   let warningText=!locked&&solarDistance<1620?'Solar heat  ·  Turn away':'';
   const exposure=smooth((1620-solarDistance)/1280);
   heat(exposure);
   for(const body of planets){
     const dist=p.distanceTo(body.centre);
     const floor=body===station?(locked&&b!==station?max(hold,min(before,station.airspace+10)):hold)
       :body.r+(locked?body===home?140:35:13);
     if(!locked&&body!==station){
       away.copy(p).sub(body.centre).normalize();
       const closing=max(0,-forward.dot(away));
       if(speed*closing>69&&dist-floor<max(103,speed*closing*1.45))warningText='Impact  ·  Brake or pull up';
       if(dist>=floor)continue;
       p.copy(body.centre).addScaledVector(away,floor+.1);
       const effect=impactSpeed(speed,closing,false);
       if(effect==='crash'){crash('Impact on '+body.name);return}
       if(effect==='capture'){
         if(body===home){target(2);api.note('Returning to the launch pad.');return}
         target(planets.indexOf(body));return
       }
       if(contact<=0)api.foley('bodywork',.82);
       contact=.72;recoil=1;speed*=.51;forward.reflect(away)
       continue
     }
     if(dist<floor){
       p.sub(body.centre).normalize().multiplyScalar(floor).add(body.centre);
       if(!locked){
         speed*=.18;recoil=.72
       }
     }
   }
   caution(warningText,exposure)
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
   if(loss){
     loss.age+=dt;
     if(loss.moving)wings.hit(loss.age,true);
     if((!loss.moving||loss.age>.28)&&loss.update(dt)){
       loss=null;finish();api.note('The skiff is back on Arrakis. Your discoveries are safe.',3.35)
     }
     return
   }
   if(jump){transit(dt);return}
   if(transfer||groundRun){
     if(!surfaceStep(dt,t,input))return;
     // Resume the orbital camera on this frame, after moving the craft
     // and the sky back to the same coordinates. Time has already advanced.
     dt=0
   }
   if(pending>=earth&&mode==='flight'){
     const i=pending;pending=-1;enterSystem(i);return
   }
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
   }else if(deep)steerDeep(dt,input);
   else{move(dt,input);fleet.clear(p,travel)}
   if(loss)return;
   const h=p.y-origin.y;
   const space=stage?smooth((h-38)/126):1;
   above(space>=.995);
   if(!high)area.update(dt,t,p,true,api.reduced);
   if(!deep)light(space,h);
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
   const arc=deep?(deep.pass?.camera??(deep.mode==='orbit'?1:0)):mode==='orbit'?1:locked&&selected<2?smooth((1.45-p.distanceTo(planets[selected].centre)/planets[selected].r)/.28):0;
   cruise+=(arc-cruise)*approach(dt,2.8);
   right.crossVectors(forward,lift).normalize();
   const localUp=away.crossVectors(right,forward).normalize();
   // Turn the engines into the approach before settling over the pad.
   // A reversal can be nearly 180 degrees. Limit the rate even when the
   // desired orientation flips in a single tick at orbital capture.
   if(!deep&&!stage&&locked&&selected===2&&p.distanceTo(entry)<215)
     matrix.lookAt(zero,bearing.copy(planets[0].centre).sub(p).normalize(),up);
   else matrix.lookAt(zero,forward,localUp);
   q.setFromRotationMatrix(matrix);
   const turnLimit=dt*(api.motion.amount?2.16:1.75)/max(.00001,chase.angleTo(q));
   chase.slerp(q,min(turnLimit,approach(dt,api.motion.amount?9/api.motion.amount:17)));
   load+=(clamp((speed-previous)/max(.001,dt*520),-1,1)-load)*approach(dt,7);
   previous=speed;
   skiff.root.quaternion.copy(chase);skiff.root.rotateZ(bank*.84);
   const power=clamp(deep?Math.sqrt(speed/3700):speed/870,0,1);
   // Load is filtered in ship space. Pitch the shoulders into acceleration
   // and absorb braking at the elbows, leaving the chase camera free.
   skiff.update(dt,t,4+power*22,-bank,-.27*load-.049*power);
   stream.visible=!api.reduced&&!!api.motion.speed&&space>.9&&speed>92;
   if(stream.visible){
     const warp=deep?clamp((speed-850)/7500,0,1):0;
     stream.position.copy(p);
     stream.material.uniforms.warp.value=warp;
     stream.material.uniforms.velocity.value.copy(forward).multiplyScalar(deep?min(2650,speed*.46):min(1180,speed))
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
   const height=2.86+entryBank*4.6+1.8*flare+(deep?(deep.course===sun?10.7:7.08):3.7)*cruise+climb*1.81+load*.28*amount;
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
   if(deep){
     if(clearing){clearing=max(0,clearing-dt);cover(smooth(clearing/.52))}
     pointer((deep.sight||selectedBody()).centre,!deep.locked);return
   }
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
   pointer(selected===2?entry:b.centre,!locked)
 }
 return {begin,update,command,target,finish,park,departAlba,button:launch,
   departEarth(){mode='flight';crossSky(earth,true)},
   get distress(){return !warning.hidden&&!(deep?deep.locked:locked)},
   get distant(){return !!(deep||jump)},get lost(){return !!loss},
   get onIce(){return !!ice?.outside},get walking(){return groundRun?.outside?(groundRun.site.air?'sulphur':'survey'):null},get motorSpeed(){return ice?ice.thrust:groundRun?groundRun.thrust:jump?30:transfer?21:deep?min(30,3+Math.sqrt(speed)*.34):min(30,speed*.055)},get active(){return !!mode},get outside(){return !deep&&!locked&&p.length()>8180&&p.distanceTo(localStar)>4100},
   intercept(){stream.visible=false},get position(){return p},get escortedAway(){return locked&&selected!==3},
   get speed(){return speed},get targetIndex(){return departFor??deep?.course??(pending>=earth?pending:selected)},
   prepareLanding,dispose(){jump?.warm?.return();clearSurvey();ice?.dispose();loss?.dispose();groundRun?.dispose();basin?.dispose();stars?.dispose();plasma.dispose();stream.removeFromParent();stream.geometry.dispose();stream.material.dispose();launch.remove();if(mode){api.root.classList.remove('airborne');api.markers.hidden=false}}}
}

// Bow-shock plasma shimmer wrapped around the skiff nose during atmospheric entry.
function entryPlasma(T,parent){
 const geom=new T.ConeGeometry(2.15,5.8,18,1,true);
 geom.rotateX(-PI/2);geom.translate(0,.28,-1.4);
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   uniforms:{clock:{value:0},strength:{value:0},colour:{value:new T.Color(0xff7e33)}},
   vertexShader:'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
   fragmentShader:`
     varying vec2 u;varying vec3 n,v;
     uniform float clock,strength;uniform vec3 colour;
     void main(){
       float rim=pow(1.-abs(dot(n,v)),1.6);
       float wave=.72+.28*sin(u.x*37.7+u.y*16.-clock*19.);
       float lead=smoothstep(.0,.28,u.y)*(1.-smoothstep(.55,1.,u.y));
       float alpha=strength*lead*(.35+.85*rim)*wave;
       vec3 col=mix(colour,vec3(1.,.96,.86),smoothstep(.45,1.,rim*wave)*lead);
       gl_FragColor=vec4(col*alpha*1.35,alpha*.72);
     }`
 });
 const mesh=new T.Mesh(geom,mat);
 mesh.visible=false;mesh.frustumCulled=false;parent.add(mesh);
 return {
   update(t,intensity,kind,reduced){
     mesh.visible=!reduced&&intensity>.03;
     if(!mesh.visible)return;
     mat.uniforms.clock.value=t;
     mat.uniforms.strength.value=intensity;
     mat.uniforms.colour.value.setHex(kind==='venus'?0xffbf38:kind==='saturn'?0x7ae3ff:kind==='mars'?0xf07a4a:0xff8236)
   },
   dispose(){mesh.removeFromParent();geom.dispose();mat.dispose()}
 }
}

// A repeating volume of ice grains and deep-space star-parallax streaks in fixed
// world coordinates. Each mark spans a short exposure along travel velocity.
function particles(T,scene){
 const g=new T.BufferGeometry(),pairs=[],layers=[];
 const total=1040;
 for(let i=0;i<total;i++){
   const far=i>=650?1:0;
   const span=far?340:220;
   const x=span*((i*.754878)%1-.5),y=span*((i*.56984)%1-.5),z=(span*.5)*Math.sin(i*33.5);
   pairs.push(x,y,z,x,y,z);
   layers.push(far,far)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pairs,3));
 g.setAttribute('aLayer',new T.Float32BufferAttribute(layers,1));
 const stream=new T.LineSegments(g,new T.ShaderMaterial({
   uniforms:{velocity:{value:new T.Vector3()},warp:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform vec3 velocity;uniform float warp;attribute float aLayer;varying float fade;varying float starTint;
     void main(){
       float span=mix(220.,340.,aLayer);
       vec3 p=mod(position-cameraPosition+span*.5,span)-span*.5;
       float end=mod(float(gl_VertexID),2.);
       float d=length(p);
       float speedLen=length(velocity);
       float layerVis=mix(1.,smoothstep(.05,.45,warp),aLayer);
       fade=(1.-end)*(1.-smoothstep(span*.18,span*.47,d))*smoothstep(8.,24.,d)*smoothstep(91.,345.,speedLen)*layerVis;
       starTint=aLayer*warp;
       float stretch=mix(.010,.0185,warp)*(1.+.45*aLayer);
       gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p-stretch*end*velocity,1.);
     }`,
   fragmentShader:`varying float fade;varying float starTint;
     void main(){
       vec3 col=mix(vec3(.89,.84,.70),vec3(.74,.89,1.08),starTint);
       gl_FragColor=vec4(col,fade*(.65+.22*starTint));
     }`
 }));
 stream.frustumCulled=false;stream.visible=false;scene.add(stream);
 return stream
}

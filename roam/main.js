import {buildNow} from './construct.js';
import {departures} from './departures.js';
import {openWheel,weaponHud} from './weaponWheel.js';
import {sceneLight} from './cityLight.js';
import {cityHero} from './cityHero.js';
import {sessions} from './sessions.js';
import {players,captureSpot,validateSpot,toSavedState,loadSpot,saveSpot,clearSpot} from './players.js';
import {postcards} from './postcard.js';
import {director} from './arrival.js';
import {modelView} from './modelView.js';
import {coords,border} from './terrain.js';
import {reader} from './reader.js';
import * as T from 'three';
import {journal} from './field.js';
import {controls} from './input.js';
import {places,firstPerson} from './places.js';
import {buildDunes} from './dunes.js';
import {venues,reserve} from './venues';
import {buildCity} from './city.js';
import {buildMoon} from './moon.js';
import {post} from './post.js';
import {tribute} from './tribute.js';
import {buildHouse} from './house.js';
import {buildCircuit} from './circuit.js';
import {buildValley} from './valley.js';
import {buildLiner} from './liner.js';
import {openArcade} from '../sun/arcade.js';
import {dialogue} from './dialogue.js';
import {graphicsSettings,lens,renderFrame,disposeScene,contextRecovery} from './graphics.js';
import {motionSettings} from './motionSettings.js';
import {simulationClock,renderPoses} from './simulation.js';
import {makeSound} from './sound.js';
import {atmosphereSettings} from './atmosphere.js';
import {createKeepsakes} from './keepsakes.js';
import {createPassport} from './passport.js';
import {createFieldCamera} from './fieldCamera.js';
const $=s=>document.querySelector(s),root=$('#stage'),world=$('#world'),book=$('#book'),inside=$('#inside');
const icons=ICONS,photos=PHOTOS;
const builders=Object.assign(venues,{
 dunes:buildDunes,city:buildCity,liner:buildLiner,circuit:buildCircuit,
 valley:buildValley,house:buildHouse,moon:buildMoon
});
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const local=location.protocol==='file:'&&location.pathname.includes('/boards/play/roam/');
function address(key){
 const page={home:'index',gallery:'gallery',letters:'letters',essay:'essay-timespan',writing:'writing'}[key];
 return local?'../../journey/'+page+'.html'+(key==='home'?'#home':''):key==='letters'?'https://letters.keithjmenezes.com/':'https://keithjmenezes.com/'+(key==='home'?'#home':page)
}
for(const a of document.querySelectorAll('[data-site]')){a.href=address('home');if(!local){a.target='_blank';a.rel='noopener'}}
let renderer;
try{
 // Only direct rendering needs multisampling on the canvas. With HDR the
 // final draw is one triangle and scene edges were already resolved.
 const options={powerPreference:'high-performance'},canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{...options,antialias:false});
 if(gl&&!gl.getExtension('EXT_color_buffer_float')){
   gl.getExtension('WEBGL_lose_context')?.loseContext();
   renderer=new T.WebGLRenderer({...options,antialias:true})
 }else renderer=new T.WebGLRenderer({...options,canvas});
 renderer.toneMapping=T.AgXToneMapping;renderer.shadowMap.type=T.PCFSoftShadowMap;
 world.appendChild(renderer.domElement);
}catch{$('#error').hidden=false}
if(renderer)start();
function start(){
 let audible=false;
 const profiles=players($),sound=makeSound(profiles),found=profiles.load();
 const touch=matchMedia('(pointer:coarse)').matches;
 const graphics=graphicsSettings(profiles.storage,TRIAL_GRAPHICS,touch);
 const atmosphere=atmosphereSettings(profiles.storage);
 const motion=motionSettings(profiles.storage,reduced),ticks=simulationClock(),poses=renderPoses(T);
 let id='dunes',cover=true,scene,camera,level,then=0,t=0,clock=0,busy=false,visible=true,arcade=null,fieldCam=null,settleClock=0,memTick=0;
 const paths={},status=()=>({id,cover,auto:level?.weapons?.id==='ak',modal:busy||book.open||!!arcade,arcade:!!arcade,photo:!!fieldCam?.active});
 const inputs=controls($,send,status),weaponButton=$('#weapons');
 const captionsOnTop=matchMedia('(max-width:750px),(pointer:coarse)');
 const mobile=()=>getComputedStyle($('#touch')).display!=='none';
 const focus=()=>world.focus({preventScroll:true});
 const voices=dialogue($,sound,profiles.storage,name=>level?.listener?.(name)??level?.chart?.(),focus,found);
 const remember=name=>{
   if(found.has(name))return;
   found.add(name);profiles.save(found);
   if(name==='answer'||name==='coordinates')stats.send()
 };
 function note(text,seconds=3.9){
   const el=$('#toast');el.hidden=!text;el.textContent=text;clock=text?seconds:0;
   if(text&&!reduced.matches){
     for(const a of el.getAnimations())a.cancel();
     el.animate([{opacity:.1,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:190,easing:'cubic-bezier(.2,.8,.2,1)'})
   }
 }
 const {foley}=sound;
 function audio(on){
   if(!on)voices.mute();
   try{sound.enable(on);audible=!!on&&!!sound.output}catch{audible=false}
   on=audible;$('#sound').innerHTML=on?icons.audio:icons.mute;$('#sound').setAttribute('aria-pressed',on);
   $('#sound').setAttribute('aria-label',on?'Mute sound':'Turn sound on')
 }
 function prompt(label){
  if($('#interact span').textContent!==label)$('#interact span').textContent=label||'';
  $('#interact').hidden=!label
 }
 function vehicle(label,keys){
   $('#switch').hidden=!label;$('#switch span').textContent=label||'';
   $('#switch').setAttribute('aria-label',label||'Vehicle');
   if(keys!=null)$('#keys').textContent=keys
 }
 const api={openPanel(title,content,kind){page(title,content,kind);return inside},closePanel:close,motion,piano:sound.piano,collision:sound.collision,speak:voices.speak,stopVoice:voices.stop,mouth:voices.mouth,spokenTime:voices.spokenTime,get speaking(){return voices.speaking},get spokenLine(){return voices.line},get speaker(){return voices.speaker},get captions(){return voices.captions},portrait,storage:profiles.storage,get player(){return profiles.name},preview:(canvas,model,angle)=>modelView(renderer,canvas,model,angle),camp:{},clear:inputs.free,buttons:inputs.buttons,route:name=>gear.route(name,level),prepare,discardNext,afterLink,cross,retire(root){root.removeFromParent();afterLink(()=>release(root,null))},get arrival(){return arrival},note,foley,prompt,vehicle,icons,photos,root,hud:$('#special'),markers:$('#markers'),
   get cover(){return cover},get audible(){return audible&&visible&&!document.hidden},get output(){return sound.world},get samples(){return sound.samples},get musicGain(){return sound.records.band},get reduced(){return reduced.matches},
   get solo(){return sound.solo},get arrivedRiding(){return (id==='dunes'&&level?level.snapshot().ride:paths.dunes?.ride)??true},audio,play,browse,read:story,exit:()=>{if(id==='jazz')api.camp.jazzReturn=true;if(id==='gym')api.camp.gymReturn=true;travel(id==='taqueria'||id==='nyc'?'melbourne':id==='jazz'||id==='gym'||id==='melbourne'?'city':'dunes',true)},go:(dest,cancel)=>{if(dest==='beach'||dest==='cantina'||dest==='garage'){api.camp[dest]=true;return travel(dest==='cantina'?'liner':'city',true,null,cancel)}if(dest==='ridge'){api.camp.ridge=true;return travel('dunes',true,null,cancel)}return travel(dest,true,null,cancel)},reserve,
   discover:(key,text)=>{const n=mail.stamps.length;mail.receipt(key,text);if(n!==mail.stamps.length)stats.send()},answer:()=>mail.answer(),
   has:key=>found.has(key),remember,mobile};
 const mail=api.post=post($,api,found,remember,page,go,close);
 const stats=sessions($,profiles,()=>({stamps:mail.stamps,coordinates:found.has('coordinates'),answer:found.has('answer')}));
 postcards($,icons,()=>({id,level,touch,graphics:graphics.level}));
 const credits=tribute($,api,page,close,begin,stats);api.credits=credits.show;
 const gear=journal($,api,found,icons);
 const film=director(T,$,api,places,inputs);
 function opening(destination){
   remember('dunes');stats.start();
   if(destination){go(destination);return}
   credits.arrive('dunes');
   note(mail.stamps.length?mail.intro():mobile()?'Tap the envelope to pick a job.':'Press P to pick a job.',4);
   film.begin('dunes',camera,level)
 }
 const guide=departures($,api,go,focus,opening);
 api.showWorlds=()=>guide.show(false);
 const keepsakes=api.keepsakes=createKeepsakes(api,{onGoldChange:enabled=>level?.setGold?.(enabled)});
 const passport=api.passport=createPassport(api,{keepsakes});
 api.atmosphere=atmosphere;
 fieldCam=api.fieldCamera=createFieldCamera(T,$,api,inputs,{
   getContext:()=>({id,camera,level,cover,busy,crossing:!!crossing,arcade:!!arcade,guideActive:guide.active(),filmPlaying:film.playing}),
   onClose:()=>{ticks.reset();focus()}
 });
 const perfSnapshot=()=>Object.freeze({
   ...graphics.telemetry(),
   place:id,touch,
   pixelRatio:+renderer.getPixelRatio().toFixed(3),
   resolution:Object.freeze([renderer.domElement.width,renderer.domElement.height]),
   drawCalls:scene?.userData?.renderStats?.calls??renderer.info.render.calls,
   triangles:scene?.userData?.renderStats?.triangles??renderer.info.render.triangles,
   geometries:renderer.info.memory.geometries,
   textures:renderer.info.memory.textures,
   programs:renderer.info.programs?.length||0
 });
 Object.defineProperty(window,'__ewPerf',{configurable:true,enumerable:true,get:perfSnapshot});
 function detail(area){
   if(!area)return;
   area.userData.automatic=graphics.mode==='auto';
   area.userData.touchAuto=touch&&area.userData.automatic;
   area.userData.lowPower=graphics.level==='performance';
   area.userData.balanced=graphics.level==='balanced';
   area.userData.perf=graphics.budget()
 }
 function readout(){
   const size=$('#resolution');
   if(size)size.value=renderer.domElement.width+' × '+renderer.domElement.height+' px'
 }
 let viewWidth,viewHeight;
 function sizeView(){
   detail(scene);detail(next?.scene);
   const w=world.clientWidth,h=world.clientHeight;
   if(!w||!h)return;
   const scale=graphics.ratio(w,h,devicePixelRatio||1);
   if(viewWidth!==w||viewHeight!==h||renderer.getPixelRatio()!==scale){
     renderer.setDrawingBufferSize(w,h,scale);viewWidth=w;viewHeight=h
   }
   readout()
 }
 function fit(){
   const w=world.clientWidth,h=world.clientHeight;if(!w||!h)return;
   graphics.reset();sizeView();
   camera.aspect=w/h;
   if(next){next.camera.aspect=w/h;next.camera.updateProjectionMatrix()}
   if(!fieldCam?.active){
     if(id==='dunes'||id==='city')camera.fov=lens(camera.aspect);
     if(id==='jazz'||id==='house')camera.fov=lens(camera.aspect,65,78)
   }
   fieldCam?.resize(w,h,camera);
   camera.updateProjectionMatrix();level?.resize?.();
   if(guide.active()&&level?.render)renderLevel()
 }
 function release(resource=scene,instance=level,resume){
   if(!resource)return;
   const dispose=disposeScene(resource,renderer);
   instance?.lighting?.dispose();
   instance?.dispose?.();
   // A jump can interrupt a village portrait or the next shop interior.
   // Stop that level now, retire its GL objects when linking finishes.
   if(instance?.preparePeople||instance&&instance===level&&id==='city')return afterLink(dispose,resume);
   dispose()
 }
 // The neighbouring district is drawn from the explorer's camera before the
 // controls change. Its geometry and resources stay live across the boundary.
 let next=null,failedApproach=null,crossing=null,arrival=null,orbit=null;
 const here=new T.PerspectiveCamera(),forward=new T.Vector3(),rotate=new T.Quaternion(),vertical=new T.Vector3(0,1,0);
 // Let pending ANGLE programs finish before Three deletes their handles.
 function afterLink(dispose,resume){
   const gl=renderer.getContext?.();
   const linked=gl?.isContextLost?.()?[]:(renderer.info?.programs||[]).filter(p=>!p.isReady());
   const deadline=performance.now()+2000;
   let deferred=false;
   function retire(){
     if(performance.now()<deadline&&linked.some(p=>p.program&&!p.isReady())&&!gl?.isContextLost?.()){
       deferred=true;requestAnimationFrame(retire);return
     }
     dispose();
     if(deferred)resume?.()
   }
   retire();return deferred
 }
 function discardNext(){
   const old=next;next=null;failedApproach=null;
   if(!old)return;
   try{
     old.build?.return();old.warming?.return()
   }finally{
     // Undefined would select the active level in release().
     const dispose=()=>release(old.scene,old.level??old.partial??null);
     if(old.warming||old.partial?.lighting)afterLink(dispose);else dispose()
   }
 }
 function prepare(dest,info,direct=false,saved){
   if(!direct&&(next?.dest===dest||failedApproach===dest))return;
   discardNext();
   const other=new T.Scene(),eye=new T.PerspectiveCamera(direct?64:61,camera.aspect,.046,1000);
   detail(other);
   const slot={dest,info,scene:other,camera:eye,direct,active:false,hud:document.createElement('div'),markers:document.createElement('div')};
   const isolated=Object.create(api);
   const camp=direct?{...api.camp}:{};
   if(direct&&id==='city'&&(dest==='jazz'||dest==='gym')&&level?.entering)isolated.fromStreet=take=>take(renderer,scene);
   // A preview can read the driver's choices and loose blocks, but a
   // passer-by should never create a save by looking through a gate.
   const storage={getItem:api.storage.getItem,setItem:(k,v)=>{if(slot.active)api.storage.setItem(k,v)}};
   Object.defineProperties(isolated,{
     camp:{get:()=>slot.active?api.camp:camp},storage:{value:storage},
     hud:{get:()=>slot.active?api.hud:slot.hud},
     markers:{get:()=>slot.active?api.markers:slot.markers},
     arrival:{value:info},
     audible:{get:()=>slot.active&&api.audible}
   });
   for(const method of ['prompt','vehicle','note','foley','speak','stopVoice','buttons'])isolated[method]=(...args)=>{
      if(slot.active)return api[method](...args);
      else slot[method]=args
   };
   next=slot;
   slot.build=builders[dest](T,other,eye,isolated,saved)
 }
 function buildStep(warm=true){
   const step=next.build.next(renderer);
   if(!step.done){if(step.value)next.partial=step.value;return}
   next.build=null;
   ready(next,step.value);
   next.partial=null;
   const light=next.level.lighting;
   if(!warm||!light)return;
   const arrivalFlight=!next.direct&&next.dest==='liner';
   const departure=arrivalFlight?level.departure?.():null;
   const fromCounter=id==='jazz'||id==='taqueria';
   next.warming=next.direct||arrivalFlight?light.prime(renderer,next.camera,departure,next.direct,fromCounter):light.approach(renderer)
 }
 function advancePreparation(){
   if(next.build)buildStep();
   else if(next.warming){
     const step=next.warming.next();
     if(step.done)next.warming=null;
     if(next.porch&&step.value==='upload')next.waiting=true;
     return step.value
   }
 }
 function failedPreparation(error){
   const dest=next?.dest;
   discardNext();
   // Don't keep attempting the same allocation every frame on approach.
   // Crossing the boundary still runs the ordinary constructor once.
   failedApproach=dest;
   console.warn('Retrying without preparation',error)
 }
 function lightScene(dest,area,level){
   if(level.render)return;
   level.lighting=sceneLight(T,area,null,dest);
   level.render=level.lighting.draw
 }
 function ready(slot,level){
   const {scene:other,dest}=slot;
   slot.level=level;
   // A chosen destination has no view through a gate. Keep simulation,
   // pickups and the first conversation on hold until the player arrives.
   if(slot.direct||dest==='liner'){lightScene(dest,other,level);return}
   if(dest==='moon'||dest==='valley')lightScene(dest,other,level);
   slot.level.update(0,0,{x:0,z:0,lookX:0,lookY:0,boost:false,jump:false,crouch:false});
   slot.sky=other.children.filter(o=>o.material?.isShaderMaterial&&o.geometry?.type==='SphereGeometry');
   const cap={valley:40,circuit:16.8}[dest];
   slot.edge=cap==null?[]:[new T.Plane(new T.Vector3(0,0,-1),cap)]
 }
 // Keep the sand intact until a neighbouring landscape can fill the gap.
 function renderLevel(dt=0){
   const visible=level.pass&&!level.airborne&&next?.level&&!next.direct&&!next.warming&&border[next.dest]?.pass&&faceGate(next.dest);
   if(level.pass)level.pass.value=visible?border[next.dest].pass:0;
   level.render(renderer,camera,visible?horizon:null,level.airborne,api.reduced?0:dt);
   fieldCam?.expose(renderer.domElement)
 }
 function faceGate(key){
   const g=border[key];
   const pos=coords(key,camera.position.x,camera.position.z);
   here.copy(camera);here.position.set(pos.x,camera.position.y-g.y,pos.z);
   here.quaternion.premultiply(rotate.setFromAxisAngle(vertical,-g.heading));here.updateMatrixWorld();
   return here.getWorldDirection(forward).z<-.025
 }
 function horizon(){
   const area=next.scene,sky=area.background,hook=area.onBeforeRender;
   area.background=null;area.onBeforeRender=()=>{};
   for(const o of next.sky)o.visible=false;
   renderer.clippingPlanes=next.edge;
   next.level.preview?.(true,true);
   renderer.autoClear=false;
   try{renderer.render(area,here)}
   finally{
     renderer.clippingPlanes=[];next.level.preview?.(false,true);renderer.autoClear=true;area.onBeforeRender=hook;area.background=sky;
     for(const o of next.sky)o.visible=true
   }
 }
 function cross(dest,info){
   if(!crossing&&!book.open&&!busy)crossing={dest,info:{...info,from:id}}
 }
 function passage(){
   const {dest,info}=crossing;crossing=null;
   // Slice the room across the fade. With no fade keep the immediate entry.
   if(dest==='house'&&!reduced.matches)return travel(dest,false,info);
   // Port Nami starts here. A skiff circling outside the pass should never
   // pay for the street, its traffic, reflections or the sea.
   if(dest==='city'||id==='city'&&dest==='dunes')return travel(dest,dest==='dunes',info);
   // The two shuttle cameras cut on the same physical movement.
   const before=!reduced.matches&&!info.berthing&&!info.approach?$('#passage'):null;
   if(before){
     before.width=renderer.domElement.width;before.height=renderer.domElement.height;
     before.getContext('2d').drawImage(renderer.domElement,0,0);
     before.getAnimations().forEach(a=>a.cancel());
     before.style.opacity='1'
   }
   if(dest==='dunes'){inputs.free();returnGate()}else inputs.unlock();
   arrival=info;
   try{enter(dest,dest==='dunes')}finally{
     arrival=null;
     if(before){
       before.style.opacity='';
       const fadeOut=before.animate([{opacity:1},{opacity:0}],{duration:dest==='dunes'?240:380,easing:'cubic-bezier(.22,1,.36,1)'});
       fadeOut.onfinish=fadeOut.oncancel=()=>{if(!before.style.opacity)before.width=before.height=0}
     }
   }
 }
 // Resolve the arrival lane while the old district still owns its gate.
 // A direct return can now build the desert during the fade.
 function doorstep(){
   const [x,z]=places[id].pos,ship=id==='liner';
   return {x,z:z+(ship?5:-4),heading:ship?0:Math.PI,ride:paths.dunes?.ride??true,crossed:id}
 }
 function returnGate(){
   if(places[id].pos&&!border[id])paths.dunes=doorstep();
   if(border[id])paths.dunes=gatePosition()
 }
 function gatePosition(){
   const gate=border[id],last=paths.dunes;
   const lane=last?.crossed===id?coords(id,last.x,last.z).x:0;
   return {x:gate.x,z:gate.z,heading:gate.heading,ride:last?.ride??true,crossed:id,lane}
 }
 // Start on the garden path. The player can turn back or open the map
 // before we know which lane they'll take through the arch.
 function prepareNeighbour(){
   try{
     // After the finish salute, assemble one piece of the return trip
     // per frame. Leave all GPU work until the track has been released.
     if(id==='circuit'){
       if(!level.resultsReady){if(next||failedApproach)discardNext();return}
       // Quick travel and the exit share this scene. Only the exit
       // should put the player back in the lane they drove in from.
       if(!next&&!failedApproach){prepare('dunes',null,true);next.results=true}
       if(next?.build)buildStep();
       return
     }
     if(id==='valley'){
       if(level.gateDistance>11){if(next||failedApproach)discardNext();return}
       if(!next&&!failedApproach&&level.gateDistance<8)prepare('dunes',null,true,gatePosition())
     }
     if(next&&!next.waiting)advancePreparation()
   }catch(error){failedPreparation(error)}
 }
 function enter(dest,restore=false){
   failedApproach=null;
   voices.stop();
   film.stop();
   if(level?.snapshot&&!(dest===id&&restore))paths[id]=level.snapshot();
   // Preserve the launch site, controls and warm sky for the physical
   // return flight. Shortcuts out of the basin release both scenes.
   const takeoff=orbit&&dest==='dunes'&&arrival?.ascent;
   if(id==='dunes'&&dest==='moon'&&arrival?.from==='dunes'){
     orbit={scene,camera,level,t,hud:[...api.hud.childNodes],pins:[...api.markers.childNodes]};
     level.park();level.lighting?.park()
   }else{
     release();
     if(orbit&&!takeoff){release(orbit.scene,orbit.level);orbit=null}
   }
   ticks.reset();gear.reset(dest);id=dest;graphics.circuit(id==='circuit');level=null;then=t=0;
   if(!cover&&dest!=='dunes'){resumeOffer=null;dunesMoved=false}
   checkpointClock=0;
   const data=places[id],beach=id==='city'&&api.camp.beach,garage=id==='city'&&api.camp.garage,cantina=id==='liner'&&api.camp.cantina;
   root.dataset.place=id;root.classList.toggle('fp',firstPerson(id));root.classList.toggle('cover',cover);
   $('#where').textContent=data.name;$('#keys').textContent=data.keys;
   const inVale=id==='valley',bag=$('#bag');
   weaponButton.hidden=true;
   bag.title=inVale?'Inventory and crafting (E or I)':'Inventory (I)';
   bag.setAttribute('aria-label',bag.title);$('#interact kbd').textContent=inVale?'F':'E';
   $('#exit').hidden=id==='dunes';$('#exit span').textContent=id==='nyc'?'Melbourne':id==='taqueria'?'Celestial Avenue':id==='melbourne'?'South Beach':id==='jazz'||id==='gym'?places.city.name:places.dunes.name;
   api.hud.replaceChildren();api.markers.replaceChildren();note('');prompt('');vehicle('');inputs.buttons(id);
   renderer.shadowMap.enabled=true;renderer.toneMappingExposure=1;
   if(!next?.direct&&(garage||beach||cantina||api.camp.jazzReturn||api.camp.gymReturn))discardNext();
   if(next?.dest===id&&(next.direct||arrival)){
     try{while(next.build)buildStep(false)}catch(error){failedPreparation(error)}
   }else discardNext();
   if(takeoff){
     ({scene,camera,level,t}=orbit);
     api.hud.append(...orbit.hud);api.markers.append(...orbit.pins);
     orbit=null;fit();level.departAlba()
   }else if(next){
     next.warming?.return();
     const pending=next;next=null;pending.warming=null;
     camera=pending.camera;scene=pending.scene;level=pending.level;pending.active=true;
     api.hud.append(...pending.hud.childNodes);api.markers.append(...pending.markers.childNodes);
     if(pending.direct){
       // Only commit the return after the staged street has taken ownership.
       if(id==='city'){
         if(api.camp.gymReturn)delete api.camp.phil;
         delete api.camp.gymReturn;delete api.camp.jazzReturn
       }
       if(garage)delete api.camp.garage;
       if(beach)delete api.camp.beach;
       if(cantina)delete api.camp.cantina;
       if(pending.note)note(...pending.note)
     }
     if(pending.buttons)inputs.buttons(...pending.buttons);
     if(pending.vehicle)vehicle(...pending.vehicle);
     if(pending.prompt)prompt(...pending.prompt);
     if(pending.results&&restore)level.arrive(paths.dunes);
     else if(arrival&&!arrival.earthReturn&&arrival!==pending.info)level.arrive?.(arrival);
     fit()
   }else{
     camera=new T.PerspectiveCamera(64,1,.046,1000);scene=new T.Scene();fit();
     try{
       level=buildNow(builders[id](T,scene,camera,api,restore?paths[id]:undefined))
     }catch(error){
       if(!restore||!paths[id])throw error;
       console.warn('Clearing incompatible saved spot for',id,error);
       paths[id]=null;clearSpot(profiles.storage);
       release(scene,null);
       camera=new T.PerspectiveCamera(64,1,.046,1000);scene=new T.Scene();fit();
       level=buildNow(builders[id](T,scene,camera,api,undefined))
     }
     fit()
   }
   if(!takeoff)level.mount?.();
   if(api.camp.earthVisit&&(id==='melbourne'||id==='nyc')){
     remember('sol-earth');
     const ship=document.createElement('button');
     ship.className='orbit-return';ship.innerHTML=icons.rocket+'Orbit';
     ship.title='Take off from Earth (T)';ship.onclick=()=>send('launch');
     api.hud.appendChild(ship)
   }else if(!['taqueria','nyc','melbourne'].includes(id))delete api.camp.earthVisit;
   lightScene(id,scene,level);
   atmosphere.apply(id,level);
   level.setGold?.(keepsakes.goldActive);
   if(!cover){
    const backAtGym=id==='gym'&&found.has('gym');
    remember(id);
    credits.arrive(id);
    if(id==='house'&&mail.ready&&!found.has('coordinates'))note('Read the envelope on the little table.',3);
    else if(id==='liner'&&!cantina&&found.has('liner-blade'))note(found.has('liner-cantina')?'The bridge lift is straight ahead. Bay 01 takes you back to Sunport.':'Ask Dot on the ramp to show you the way to the band.',3.6);
    else if(beach)note('Turn left at the Beach sign.',2.15);
    else if(id==='city'&&arrival?.from==='dunes'&&!api.has('altima'))note('Lucky’s Garage is on your left.',2.15);
    else if(!backAtGym&&!level.entering&&!level.locked&&id!=='valley'&&!cantina&&!garage&&(!restore||!paths[id]))note(mobile()?data.touch:data.hint,3.35);
    if(id==='dunes'&&found.has('sunflower')&&!found.has('bloom')){
      remember('bloom');note('Looks like you watered the whole planet.',4.2)
    }
   }
   focus();
   if(id==='dunes'&&arrival?.earthReturn){level.departEarth();note('')}
   else if(id==='dunes'&&api.camp.launch){delete api.camp.launch;level.action('launch')}
   else if(!cover&&!takeoff&&id!=='melbourne'&&id!=='taqueria'&&id!=='nyc')film.begin(id,camera,level,arrival?.from==='dunes');
   settleClock=!cover&&!takeoff&&!film.playing&&!api.reduced&&motion.amount>0?.42:0;
   sound.change(level.soundArea||id,level.motorSpeed,level.soundPan,level.ambience);
   draw(0)
 }
 function travel(dest,restore=false,inlet=null,cancel){
   guide.close();
   if(busy||!places[dest])return;
   if(!builders[dest]){
     // Keep the current room alive until we have its replacement.
     if(book.open)close();
     busy=true;inputs.free();root.inert=true;
     const waiting=setTimeout(()=>note('Opening '+places[dest].name+'…'),350);
     reserve(dest).then(ok=>{
       clearTimeout(waiting);busy=false;root.inert=false;inputs.free();
       if(ok){note('');travel(dest,restore,inlet)}
       else{cancel?.();note('Couldn’t open '+places[dest].name+'. Try again.')}
     });
     return
   }
   if(dest==='nyc')paths.nyc=restore&&id==='melbourne'?{train:true}:null;
   if(dest==='melbourne')paths.melbourne=inlet?.stop?inlet:restore&&id==='nyc'?{train:true}:restore&&id==='taqueria'?{supper:true}:null;
   if(book.open)close();cover=false;busy=true;
   const driving=inlet&&dest==='city';
   if(driving)inputs.unlock();else inputs.free();
   if(id==='valley'&&next?.dest==='dunes'&&!restore)discardNext();
   if(restore&&dest==='dunes')returnGate();
   const curtain=$('#transition');
   const veils={dunes:['#332016','#160e0b'],city:['#291b2c','#110b15'],melbourne:['#20232e','#0e1017'],nyc:['#101629','#070912'],valley:['#1f2a1d','#0e140e'],circuit:['#172c38','#0b151d'],liner:['#141d2b','#080c14'],moon:['#0d111a','#05070c']};
   const [vHi,vLo]=veils[dest]||['#1a141d','#120e13'];
   curtain.style.setProperty('--veil-hi',vHi);curtain.style.setProperty('--veil-lo',vLo);
   if(inlet)root.setAttribute('aria-busy','true');
   if(!reduced.matches)curtain.style.opacity='1';
   const run=()=>{
     root.inert=false;if(!driving)inputs.free();
     arrival=inlet;
     try{enter(dest,restore)}
     finally{
       arrival=null;busy=false;root.removeAttribute('aria-busy');curtain.style.opacity='0';
       if(!reduced.matches)curtain.animate([{opacity:1},{opacity:0}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'})
     }
   };
   const prepared=dest==='dunes'&&next?.dest===dest&&next.direct&&(restore||next.results||api.camp.launch&&next.porch);
   if(next?.porch&&!prepared)discardNext();
   // A reduced-motion return has no fade but can still have most of
   // the desert left to build. Yield between groups on that trip too.
   if(reduced.matches&&!inlet&&!(id==='circuit'&&dest==='dunes')){run();return}
   // Preserve the live joystick and key-up events while crossing.
   if(!driving)root.inert=true;
   const fade=reduced.matches?null:curtain.animate([{opacity:0},{opacity:1}],{duration:144,easing:'ease-out'});
   const finish=()=>requestAnimationFrame(run);

   if(orbit){release(orbit.scene,orbit.level);orbit=null}
   if(dest==='moon'){
     fade.onfinish=finish;return
   }
   // Commit to one destination, then share the existing fade with its
   // builder. Each slice ends between complete groups of objects.
   function chunk(first){
     try{
       if(first&&!prepared)prepare(dest,driving?inlet:null,true,restore?paths[dest]:undefined);
       const end=performance.now()+8;
       do{
         // The last rendered frame stays under the fade. Free its GPU
         // resources before uploading the destination's large textures.
         if(level&&next.direct&&next.warming){
           if(level.snapshot&&!(dest===id&&restore))paths[id]=level.snapshot();
           const waiting=release(scene,level,()=>chunk(false));
           level=scene=null;
           if(waiting)return
         }
         if(advancePreparation()==='linking'){
           requestAnimationFrame(()=>chunk(false));return
         }
       }while((next.build||next.warming)&&performance.now()<end);
       if(next.build||next.warming){
         // A chain of scheduler.yield continuations can starve the fade on
         // Chromium. A fresh task leaves room for the next frame and input.
         if(window.scheduler?.postTask)window.scheduler.postTask(()=>chunk(false));
         else setTimeout(chunk,0);
         return
       }
     }catch(error){failedPreparation(error)}
     if(!fade||fade.playState==='finished')finish();else fade.onfinish=finish
   }
   // On touch devices, wait for the fade to cover the screen and release
   // the old scene before building the destination so two worlds never
   // overlap in unified RAM/IOSurface memory (except doorway street grabs).
   const releaseFirst=touch&&!prepared&&!driving&&!(id==='city'&&(dest==='jazz'||dest==='gym')&&level?.entering);
   function startBuild(){
     if(releaseFirst&&level){
       if(level.snapshot&&!(dest===id&&restore))paths[id]=level.snapshot();
       const waiting=release(scene,level,()=>chunk(true));
       level=scene=null;
       if(waiting)return
     }
     chunk(true)
   }
   if(releaseFirst&&fade)fade.onfinish=startBuild;
   else setTimeout(startBuild,0)
 }
 let resumeOffer=null,lastSpotSig='',checkpointClock=0,dunesMoved=false,lostSpot=null,previousRefresh=0,repaint=null;
 const checkpointState=()=>({cover,busy,crossing:!!crossing,arcade:!!arcade,guide:guide.active(),film:film.playing});
 function spotSignature(spot){
   if(!spot)return '';
   const r=n=>Math.round(n*20);
   if(spot.id==='dunes')return 'dunes:'+r(spot.x)+':'+r(spot.z)+':'+r(spot.heading)+':'+Number(spot.ride);
   if(spot.id==='city')return 'city:'+r(spot.x)+':'+r(spot.z)+':'+r(spot.yaw)+':'+spot.seat+':'+spot.berth+':'+Number(spot.fare)+':'+spot.cars.map(c=>r(c[0])+','+r(c[1])).join(';');
   if(spot.id==='melbourne'&&spot.stop)return 'melbourne:'+r(spot.stop.x)+':'+r(spot.stop.z)+':'+r(spot.stop.yaw);
   return spot.id
 }
 function saveCheckpoint(force=false){
   if(cover||gpu.lost)return null;
   if(id==='dunes'&&!dunesMoved&&!force&&resumeOffer)return null;
   const spot=captureSpot(id,level,checkpointState());
   if(!spot)return null;
   const sig=spotSignature(spot);
   if(!force&&sig===lastSpotSig)return spot;
   if(saveSpot(profiles.storage,spot)){
     lastSpotSig=sig;
     if(id!=='dunes'||dunesMoved)resumeOffer=null
   }
   return spot
 }
 function resumeTo(spot){
   const valid=validateSpot(spot);
   if(!valid)return;
   const saved=toSavedState(valid);
   if(valid.id==='melbourne'){
     travel('melbourne',true,saved?.stop?saved:null);
     return
   }
   if(saved)paths[valid.id]=saved;
   travel(valid.id,true)
 }
 const resumeBtn=document.createElement('button');
 resumeBtn.id='resume-spot';resumeBtn.type='button';resumeBtn.hidden=true;
 $('#signin').append(resumeBtn);
 let titleSpot=null;
 profiles.onStatus(spot=>{
   titleSpot=spot&&spot.id!=='dunes'&&places[spot.id]?spot:null;
   resumeBtn.hidden=!titleSpot;
   if(titleSpot)resumeBtn.innerHTML='<span>Return to '+places[titleSpot.id].name+'</span> '+icons.arrow
 });
 resumeBtn.onclick=()=>{if(titleSpot)begin(titleSpot)};
 const contextOverlay=document.createElement('section');
 contextOverlay.id='context-lost';contextOverlay.setAttribute('role','alertdialog');contextOverlay.setAttribute('aria-modal','true');
 contextOverlay.setAttribute('aria-labelledby','gpu-title');contextOverlay.hidden=true;
 contextOverlay.innerHTML='<div class="gpu-card"><h2 id="gpu-title">Graphics paused</h2>'+
   '<p id="gpu-copy">Your browser paused the 3D view while this tab was away. Waiting for it to resume, or reload to pick up where you left off.</p>'+
   '<div class="gpu-actions"><button type="button" id="gpu-reload" class="paper">Reload now '+icons.reset+'</button>'+
   '<a class="site-link" href="'+address('home')+'"'+(local?'':' target="_blank" rel="noopener"')+'>Enter site '+icons.out+'</a></div></div>';
 root.append(contextOverlay);
 const gpuCopy=contextOverlay.querySelector('#gpu-copy'),gpuReload=contextOverlay.querySelector('#gpu-reload');
 gpuReload.onclick=()=>{saveCheckpoint(true);location.reload()};
 const gpu=contextRecovery(renderer.domElement,{
   onLost(){
     lostSpot=captureSpot(id,level,checkpointState());
     if(lostSpot)saveSpot(profiles.storage,lostSpot);
     if(repaint!==null){cancelAnimationFrame(repaint);repaint=null}
     then=previousRefresh=0;ticks.reset();
     voices.stop();inputs.free();level?.pauseFilm?.();discardNext();
     sound.enable(false);
     gpuCopy.textContent='Your browser paused the 3D view while this tab was away. Waiting for it to resume, or reload to pick up where you left off.';
     contextOverlay.hidden=false;gpuReload.focus({preventScroll:true})
   },
   onRestore(){
     renderer.resetState?.();
     viewWidth=viewHeight=0;
     try{release()}catch{}
     if(orbit){try{release(orbit.scene,orbit.level)}catch{}orbit=null}
     level=scene=null;discardNext();
     then=previousRefresh=0;ticks.reset();graphics.reset();
     let restore=false;
     if(lostSpot&&lostSpot.id===id){
       const saved=toSavedState(lostSpot);
       if(saved){paths[id]=saved;restore=true}
     }
     lostSpot=null;
     enter(id,restore);
     contextOverlay.hidden=true;
     sound.enable(visible&&audible);
     visibility();
     if(!cover&&!book.open)focus();
     if(!cover)note('Graphics restored.',2.6)
   },
   onRestoreFailed(error){
     console.warn('WebGL recovery failed',error);
     gpuCopy.textContent='Your browser could not restore the 3D view automatically. Reload to pick up where you left off.';
     contextOverlay.hidden=false;gpuReload.focus({preventScroll:true})
   }
 });
 function begin(resume){
   if(!cover)return;
   const requested=resume&&typeof resume==='object'&&'v' in resume?validateSpot(resume):null;
   const switched=profiles.select(found);
   if(switched){
     motion.reload();graphics.load();atmosphere.load();keepsakes.reload();passport.reload();fieldCam.reload();sound.records.reload();
     found.clear();for(const item of profiles.load())found.add(item);
     discardNext();
     mail.render()
   }
   const savedSpot=requested||loadSpot(profiles.storage);
   const restoreDunes=!requested&&savedSpot?.id==='dunes'&&(Math.hypot(savedSpot.x,savedSpot.z-2)>4||!savedSpot.ride);
   if(switched||restoreDunes){
     if(restoreDunes)paths.dunes=toSavedState(savedSpot);
     enter('dunes',restoreDunes)
   }
   if($('#sound').hasAttribute('aria-pressed'))profiles.storage.setItem('km.mute',audible?'no':'yes');
   else audio(profiles.storage.getItem('km.mute')!=='yes');
   const first=!found.has('dunes')&&!mail.stamps.length&&!found.has('coordinates');
   cover=false;root.classList.remove('cover');foley('unfold',.73);focus();
   lastSpotSig='';checkpointClock=0;dunesMoved=false;
   if(requested&&requested.id!=='dunes'){
     resumeOffer=null;
     remember('dunes');stats.start();
     resumeTo(requested);
     return
   }
   resumeOffer=savedSpot&&savedSpot.id!=='dunes'?savedSpot:null;
   if(restoreDunes){
     remember('dunes');stats.start();
     credits.arrive('dunes');
     note('Back where you left off on Arrakis.',3.4);
     return
   }
   if(first)guide.show(true);else opening();
 }
 function stopArcade(){
   voices.stop();arcade?.();arcade=null;$('#arcade').hidden=true;$('#ui').hidden=false;inputs.clear();then=0;focus()
 }
 function play(which){
   voices.stop();inputs.free();sound.change('arcade');$('#arcade').hidden=false;$('#ui').hidden=true;
   arcade=openArcade(which,$('#arcade'),{onExit:stopArcade,foley,storage:profiles.storage,returning:found.has('port-jack'),speak:voices.speak,onScore:(score,meta)=>passport.submit(meta.trackId,score,meta),onWin:score=>{
     const first=!found.has('port-'+which);
     remember('port-'+which);
     $('#arcade .sa-rule').textContent=which==='orbit'?'You scored '+score+'.':first?'You beat Mox. His token is in your inventory.':'You beat Mox again.'
   }})
 }
 let saveReading;
 function close(){
   fieldCam?.revokeUrls();
   if(saveReading){saveReading();saveReading=null;level?.refresh?.()}
   if(id==='moon'&&book.className==='answer'){
     credits.arrive('moon');
     if(profiles.storage.getItem('km.chiefs.round')!=null&&!found.has('ren-call')){
       remember('ren-call');api.speak('Ren','Did you find what you went up there for? Your ice has melted.',null,null,true)
     }
   }
   book.onkeydown=book.onkeyup=null;book.close();inside.replaceChildren();$('#booktop').replaceChildren();inputs.clear();then=0;focus()
 }
 function page(title,html,kind){
   level?.pauseFilm?.();voices.stop();inputs.free();book.onkeydown=book.onkeyup=null;book.className=kind==='story'?'reading':kind;
   note('');$('#booktop').textContent=title;inside.innerHTML=html;
   if((kind==='atlas'||kind==='postbook')&&!profiles.saved()){
     const warn=document.createElement('div');warn.className='unsaved';warn.role='status';
     warn.textContent='Some progress is only in this tab. Keep it open while you play.';
     inside.prepend(warn)
   }
   if(!book.open)book.showModal();book.scrollTop=0;$('#close').focus({preventScroll:true})
 }
 function portrait(){
   // The two first-person rooms use the same street outfit.
   if(!level.portrait&&['jazz','house'].includes(id)){
     const avatar=cityHero(T,api.reduced);avatar.update(0,0,0);
     level.portrait=avatar.root;avatar.root.visible=false;scene.add(avatar.root)
   }
   const who=level.portraitName||'Keith';
   page(places[id].name,'<h2 id="heading"></h2><canvas tabindex="0" aria-label="Drag or use the arrow keys to turn the model"></canvas><footer><button class="back">'+icons.arrow+' Missions</button><button class="zoom">Closer</button></footer><p>Drag to turn.</p>','portrait');
   $('#heading').textContent=who;
   const canvas=inside.querySelector('canvas'),zoom=inside.querySelector('.zoom');
   const turn=modelView(renderer,canvas,level.portrait,id==='circuit'?-.57:-.24,id);
   zoom.hidden=id==='circuit';zoom.onclick=()=>{zoom.textContent=canvas.classList.toggle('closeup')?'Full view':'Closer';turn()};
   inside.querySelector('.back').onclick=mail.open
 }
 function browse(key='home'){saveReading=reader(key,page,inside,local,profiles.storage)}
 for(const a of document.querySelectorAll('[data-site]'))a.onclick=e=>{e.preventDefault();if(!level?.locked)browse()};
 function story({title,body,image,link,linkText,kicker,button,run}){
   page(kicker||places[id].name,'<h2 id="heading">'+title+'</h2>'+(image!=null?'<img class="print" alt="" src="'+(typeof image==='number'?photos[image]:image)+'">':'')+'<p>'+body+'</p>'+
    (link?'<a class="story" target="_blank" rel="noopener" href="'+address(link)+'">'+linkText+' '+icons.out+'</a>':'')+
    (button?'<button class="action">'+button+' '+icons.arrow+'</button>':''),'story');
   if(link)$('#book .story').onclick=e=>{e.preventDefault();browse(link)};
   if(button)$('#book .action').onclick=()=>{close();run()}
 }
 function rescue(){
   if(book.open)close();
   begin();inputs.free();
   lastSpotSig='';checkpointClock=0;
   if(level.recover){
     level.recover();
     if(!saveCheckpoint(true))clearSpot(profiles.storage)
   }else{
     clearSpot(profiles.storage);
     travel(id)
   }
 }
 function go(k,stop){
   if(busy)return;
   if(k==='melbourne'&&stop){
     if(id!=='melbourne'){travel(k,true,{stop});return}
     // Keep the street, its trams and the camera mode alive between stops.
     close();gear.clearRoute();level.visit(stop);draw(0);
     return
   }
   if(k==='launch'){
     if(!found.has('coordinates'))return;
     if(id==='dunes'){close();begin();level.equip('alba')}
     else{api.camp.launch=true;api.camp.ridge=true;travel('dunes')}
     return
   }
   if(k==='ridge'){api.camp.ridge=true;travel('dunes');return}
   if(k==='beach'||k==='cantina'||k==='garage'){
     api.camp[k]=true;travel(k==='cantina'?'liner':'city');return
   }
   if(k===id){close();begin()}else travel(k)
 }
 function atlas(local){
   const offer=resumeOffer&&resumeOffer.id!==id?resumeOffer:null;
   gear.atlas(id,level,page,inside,go,rescue,()=>{close();begin()},local,offer,spot=>{
     close();resumeOffer=null;resumeTo(spot)
   });voices.settings();motion.settings();
   $('#records').onclick=()=>sound.records.settings(page,()=>atlas(local));
   const camBtn=$('#open-camera');if(camBtn)camBtn.onclick=()=>{close();fieldCam.open()};
   const rollBtn=$('#open-roll');if(rollBtn)rollBtn.onclick=()=>fieldCam.openRoll();
   const option=$('#graphics');
   option.value=graphics.mode==='balanced'?'auto':graphics.mode;readout();
   option.onchange=()=>{
     graphics.select(option.value);sizeView();
     renderLevel()
   };
   const atmo=$('#atmosphere'),atmoNote=$('#atmosphere-note');
   if(atmo){
     atmo.value=atmosphere.mode;
     if(atmoNote)atmoNote.value=atmosphere.noteFor(id,level);
     atmo.onchange=()=>{
       atmosphere.select(atmo.value);atmosphere.apply(id,level);
       if(atmoNote)atmoNote.value=atmosphere.noteFor(id,level);
       renderLevel(0)
     }
   }
 }
 function send(cmd,local=false,tap){
   if(gpu.lost||busy||crossing||level?.caught)return;
   if(guide.active())return;
   if(level?.entering&&!(level.wheel&&(cmd==='wheel'||cmd==='wheelTap'))){
     if(cmd==='switch'||cmd==='escape')level.cancelDoor?.();
     return
   }
   if(level?.locked&&['map','exit','post','bag','wheel','wheelTap','reset','escape'].includes(cmd))return;
   if(film.playing){
     film.stop();
     if(cmd==='jump'||cmd==='use'||cmd==='escape'||cmd==='primary'||cmd==='start')return
   }
   if(arcade){if(cmd==='close')stopArcade();return}
   if(fieldCam?.active){if(cmd==='close'||cmd==='escape'||cmd==='camera')fieldCam.close();return}
   if(book.open){if(cmd==='close'||cmd==='escape'||cmd==='map')close();return}
   if(cover){begin();if(guide.active()||cmd==='start'||cmd==='primary')return;film.stop()}
   if(voices.control(cmd))return;
   if(cmd==='camera'){fieldCam.toggle();return}
   if(level.cancelPhoto&&['map','post','bag','wheel','wheelTap','escape','exit'].includes(cmd)){
     if(level.cancelPhoto()&&cmd==='escape')return
   }
   if(cmd==='post'){mail.open();return}
   if(cmd==='map'||cmd==='escape'){atlas(local);return}
   if(cmd==='exit'&&!level.airborne){if(level.leaveOffice?.())return;if(id!=='dunes')api.exit();else atlas();return}
   if(cmd==='wheel'||cmd==='wheelTap'){
     if(id==='dunes'&&level.airborne){level.action('chart');return}
     if(level.wheel){openWheel(level.wheel,page,inside,close,api,cmd==='wheel',!level.weapons,id);return}
     cmd='bag'
   }
   if(cmd==='bag'){
     gear.pack(id,level,page,inside,close);
     if(level.wheel){
       const quick=document.createElement('button');quick.className='weapon-link';
       quick.textContent='Weapons';quick.onclick=()=>openWheel(level.wheel,page,inside,close,api,false,!level.weapons,id);
       $('#booktop').append(quick)
     }
     return
   }
   if(cmd==='launch'&&api.camp.earthVisit&&(id==='nyc'||id==='melbourne')){
     if(!level.locked&&!level.entering)travel('dunes',true,{earthReturn:true});
     return
   }
   if(cmd==='reset'){rescue();return}
   if(id==='dunes'&&(cmd==='switch'||cmd==='jump'))sound.records.setOut();
   level.action?.(cmd,tap)
 }
 $('#post').onclick=()=>send('post');
 const hudCamera=$('#camera-btn');if(hudCamera)hudCamera.onclick=()=>send('camera');
 $('#dedication').onclick=credits.show;
 weaponButton.onclick=()=>send('wheelTap');
 $('#bag').onclick=()=>send('bag');$('#map').onclick=()=>send('map');$('#radar').onclick=()=>send('map',true);$('#close').onclick=close;
 $('#sound').onclick=()=>{audio(!audible);if(!cover)profiles.storage.setItem('km.mute',audible?'no':'yes');focus()};
 $('#signin').onsubmit=e=>{e.preventDefault();begin()};
 for(const [selector,key] of [['#exit','exit'],['#interact','use'],['#switch','switch']])$(selector).onclick=()=>{focus();send(key)};
 book.addEventListener('cancel',e=>{e.preventDefault();close()});
 book.onclick=e=>{if(e.target!==book||!e.detail)return;const b=book.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()};
 let coastTime=0;
 function draw(dt,wall=dt){
   const data=inputs.read(dt);
   if(fieldCam?.active){
     if(clock>0&&(clock-=dt)<=0)$('#toast').hidden=true;
     fieldCam.update(dt,data,camera,id,level);
     camera.updateMatrixWorld();renderLevel(0);
     return
   }
   if(cover&&(data.x||data.z||data.lookX||data.lookY)){begin();return}
   if(film.playing){
     if(film.interrupt(data))film.stop();
     else if(film.draw(dt,t,renderer,scene)){
       t+=dt;
       if(id==='moon')sound.change(level.soundArea,level.motorSpeed);
       if(dt&&!busy)level.preparePeople?.(renderer,level.lighting);
       gear.warm();
       if(dt&&id==='valley')prepareNeighbour();
       return
     }
   }
   // Compact layouts use the same space for subtitles and rewards.
   const covered=voices.speaking&&(id==='dunes'||id==='valley'||captionsOnTop.matches);
   if(clock>0&&!covered&&(clock-=dt)<=0)$('#toast').hidden=true;
   if(!cover)stats.tick(id,wall,data);
   if(!cover&&id==='dunes'&&(data.x||data.z)){dunesMoved=true;sound.records.setOut()}
   if(!cover&&dt>0&&(checkpointClock+=wall)>=10){checkpointClock=0;saveCheckpoint()}
   const current=level;
   let mix=1;
   if(dt){
     mix=ticks.advance(dt,data,(step,control,lastStep)=>{
       poses.capture(camera,current);
       t+=step;current.update(step,t,control,lastStep);
       return level===current&&!crossing&&!busy&&!book.open&&!arcade
     });
   }else{
     ticks.reset();poses.capture(null,{});current.update(0,t,data)
   }
   if(level!==current)return;
   if('wheel' in current)weaponHud(weaponButton,current.wheel,!current.weapons);
   if(id==='city'){
     const back=current.upstairs?'Street':places.dunes.name;
     if($('#exit span').textContent!==back)$('#exit span').textContent=back
   }
   voices.tick(dt);gear.tick(level,t,cover);
   sound.change(level.soundArea||id,level.motorSpeed,level.soundPan,level.ambience);
   // Keep input and the simulation responsive when parked. Only the 3D
   // scene drops to half rate after waiting on the grid or pausing a replay.
   if(id==='circuit'&&current.resting&&graphics.mode!=='high'&&dt){
     coastTime+=dt;
     if(coastTime<.028)return
   }
   coastTime=0;
   poses.draw(camera,current,mix);
   let settleFov=0;
   if(settleClock>0&&dt>0&&!api.reduced&&motion.amount>0){
     const ratio=settleClock/.42,ease=ratio*ratio*ratio;
     settleFov=camera.fov;
     camera.fov=settleFov+2.2*ease*motion.amount;
     camera.updateProjectionMatrix();
     settleClock=Math.max(0,settleClock-dt)
   }
   camera.updateMatrixWorld();renderLevel(dt);
   if(settleFov){camera.fov=settleFov;camera.updateProjectionMatrix()}
   poses.restore();
   if(dt&&level.airborne)level.prepareLanding?.(renderer,level.lighting);
   else if(dt&&!busy)level.preparePeople?.(renderer,level.lighting);
   if(crossing)passage();
   else if(dt&&!busy)prepareNeighbour()
 }
 // Reading the letter gives us time to build the same desert for a walk
 // out the front door or a flight. Leave the controls and textures at home
 // until the player actually goes outside.
 function readySkiff(){
   if(failedApproach==='dunes')return;
   try{
     if(!next){prepare('dunes',null,true,doorstep());next.porch=true}
     const end=performance.now()+5;
     while(next?.porch&&!next.waiting&&(next.build||next.warming)&&performance.now()<end){
       if(advancePreparation()==='linking')break
     }
   }catch(error){failedPreparation(error)}
 }
 function visibility(){
   // Browsers can stop callbacks before the first hidden frame. Discard
   // the elapsed time here so a return never plays four catch-up steps.
   then=previousRefresh=0;ticks.reset();
   if(gpu.lost||!visible||document.hidden){
     if(!gpu.lost&&(document.hidden||!visible))saveCheckpoint(true);
     if(repaint!==null)cancelAnimationFrame(repaint);
     repaint=null;level?.pauseFilm?.()
   }else if(repaint===null)repaint=requestAnimationFrame(frame)
 }
 function frame(now){
   if(gpu.lost){repaint=null;return}
   repaint=requestAnimationFrame(frame);
   const refresh=now-previousRefresh;previousRefresh=now;
   if(arcade){
     const dt=then?Math.max(0,(now-then)*.001):0;
     voices.tick(dt);arcade.mouth?.(voices.mouth('Mox'));
     stats.tick('arcade',dt,{});then=now;return
   }
   if(book.open&&book.className==='notice'&&id==='house'&&!busy)readySkiff();
   if(book.open||busy||guide.active()){then=0;ticks.reset();return}
   if(then&&graphics.mode!=='high'&&!renderFrame(now-then,refresh))return;
   const dt=then?Math.max(0,(now-then)*.001):0;
   then=now;
   if(dt===0)graphics.reset();
   else if(graphics.sample(dt*1000)&&!busy&&!crossing&&!film.playing)sizeView();
   if(++memTick>=60){
     memTick=0;
     const heap=(performance.memory?.usedJSHeapSize||0)/1048576;
     if(graphics.observeMemory({textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,jsHeapMiB:heap})&&!busy&&!crossing&&!film.playing)sizeView()
   }
   draw(Math.min(4/60,dt),dt)
 }
 enter('dunes');
 new ResizeObserver(fit).observe(world);
 // The form can be visible before a slow connection delivers the module.
 $('#traveller').disabled=$('#start').disabled=false;
 new IntersectionObserver(([e])=>{
   if(visible===e.isIntersecting)return;
   visible=e.isIntersecting;
   visibility();
   if(!visible){voices.stop();inputs.free();stats.send()}
   // Scrolling an embedded game offscreen leaves the document visible.
   // Pause the mixer without changing the player's saved sound setting.
   sound.enable(visible&&audible&&!gpu.lost)
 }).observe(root);
 addEventListener('pagehide',()=>saveCheckpoint(true));
 document.addEventListener('visibilitychange',visibility);
 visibility()
}

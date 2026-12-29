import {rise as beat} from './teaMotion.js';
import {homestead,lampLight} from './homestead.js';
import {bootHeight,headroom,lockCamera,clearView,underfoot} from './airlock.js';
import {lens} from './graphics.js';
import {castMap} from './portFaces.js';
import portraits from './surfaces/sirocco.webp';
import faces from './siroccoHeads.json' with {type:'json'};
import {sunPatrol} from './sunPatrol.js';
import {keithHead} from './keith.js';
import {patrol} from './patrol.js';
import {stationSite,surfaceSun} from './sky.js';
import {contactShadows} from './contactGround.js';
import {interceptors} from './interceptors.js';
import {fieldItems} from './fieldLog.js';
import {flight} from './flight.js';
import {buildSunport} from './sunport.js';
import {transfer} from './transfer.js';
import {border,coords,rim,turnout,shelter,well,steps,slideOrchard} from './terrain.js';
import {buildBasin} from './basin.js';
import {makeTraveller} from './rover.js';
import {lossCard} from './knockout.js';
import {wildlife} from './worm.js';
import {makeSkiff} from '../sun/skiff.js';
import {plateHull} from './airframe.js';
import {mountKeepsake} from './keepsakeProp.js';
import {buildSietches} from './sietch.js';
import {places,main} from './places.js';
import {createFlow,resetFlow,crestLaunch,stepAir,landingFlow,targetSkiffSpeed} from './desertFlow.js';
import {buildDesertChimes} from './desertChimes.js';
import {buildDesertSkyLife} from './desertSkyLife.js';
const {sin,cos,min,max,PI,exp,abs,hypot}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const escapeArcs=[.65,1.15,1.55,2.14,2.7,PI],escapeRadii=[.32,.88,1.9];
export function* buildDunes(T,scene,camera,api,saved){
 const area=yield* buildBasin(T,scene,camera),{ground:h,surfaceY,block,blocked:outside}=area;
 yield;
 const cast=castMap(T,null,faces.heads);
 const villages=yield* buildSietches(T,scene,api,area,camera,cast);
 yield;
 const [sx,sz]=places.liner.pos,port=yield* buildSunport(T,scene,h,api,sx,sz,area.court,cast);
 yield;
 const patrols=sunPatrol(T,scene,area.surfaceY,api,sx,sz);
 yield;
 const chimes=buildDesertChimes(T,scene,api,area);
 const skyLife=buildDesertSkyLife(T,scene,api,area);
 const transit=yield* transfer(T,scene,camera,api,port,area,sx,sz);
 let uploading=true,linking;
 function preparePeople(renderer,light){
   // The port appears at 210 m. Start its shaders while crossing the
   // ridge, then wait until 92 m to fetch the shared portraits.
   if(orbital.active||transit.active||api.cover)return;
   try{
     if(linking){
       if(linking.next().done)linking=null;
       return
     }
     // The first acceleration can bring the worm up beside the skiff.
     // Prepare its skin and sand before that first steering input.
     if(worm.figure){
       const root=worm.figure;worm.figure=null;
       if(!root.visible){linking=light.firstFigure(renderer,camera,root);return}
     }
     const range=hypot(player.x-sx,player.z-sz);
     if(port.skyline&&range<276){
       const root=port.skyline;port.skyline=null;
       if(range>=210){
         linking=light.firstFigure(renderer,camera,root,true);
         return
       }
     }
     if(patrols.figure&&range<185){
       const root=patrols.figure;patrols.figure=null;
       if(range>=123){
         linking=light.firstFigure(renderer,camera,root);
         return
       }
     }
     const place=port.figure&&range<125?port:
       villages.figure&&min(hypot(player.x-steps.x,player.z-steps.z),hypot(player.x-well.x,player.z-well.z))<125?villages:null;
     if(place){
       const root=place.figure;
       place.figure=null;
       cast.load(portraits);
       linking=light.firstFigure(renderer,camera,root)
     }else if(uploading&&cast.ready.value){
       uploading=false;renderer.initTexture(cast.map)
     }
   }catch(error){
     linking=null;console.warn('Preparing the desert cast failed',error)
   }
 }
 function stopLinking(){
   linking?.return();linking=null
 }
 function board(info){
   leaveMarket();transit.board(info);
   if(transit.active)skiff.root.visible=pilot.root.visible=false
 }
 area.block=(x,z)=>block(x,z)||villages.blocked(x,z)||port.blocked(x,z)||patrols.blocked(x,z)||chimes.blocked(x,z);
 const cameraWall=(x,z)=>block(x,z)||villages.blocked(x,z,false)||port.blocked(x,z,false);
 const blocked=area.blocked=(x,z)=>outside(x,z)||villages.blocked(x,z)||port.blocked(x,z)||patrols.blocked(x,z)||chimes.blocked(x,z);
 if(api.has('sunflower'))area.bloom(api.cover||api.reduced);
 const V=(...a)=>new T.Vector3(...a);
 yield;
 const skiff=makeSkiff(T,scene,keithHead,{dust:false,gold:!!api.keepsakes?.goldActive});
 plateHull(T,scene,skiff.fairing,'skiff');
 const tape=mountKeepsake(T,scene,api,'dunes',{ground:h,isPaused:()=>!!(orbital.active||transit.active||caught||api.cover)});
 // Sample the moving fairing after the main draw, including suspension
 // and bank. Keep the effect off the pilot's view and out of vacuum.
 let heatTime=0;
 scene.userData.exhaust=(eye,jets,u)=>{
   if(!ride||!skiff.root.visible||orbital.active||transit.active||api.cover||api.reduced||!api.motion.amount||caught)return;
   const power=min(1,abs(pace)/24);
   if(power<.12)return;
   const body=skiff.root.children[0].matrixWorld;
   for(let i=0;i<4;i++){
     const p=jets[i].set(i<2?-.684:.684,.716,i%2?2.02+1.19*power:1.54).applyMatrix4(body).applyMatrix4(eye.matrixWorldInverse);
     if(p.z>-.7||p.z< -21)return;
     p.set(-p.x/p.z,-p.y/p.z,-p.z)
   }
   u.set(power*api.motion.amount,heatTime)
 };
 yield;
 const pilot=makeTraveller(T,(x,z)=>max(villages.rockTop(x,z),bootHeight(x,z,surfaceY(x,z))));
 function sing(){
   api.foley('singing')
 }
 yield;
 const worm=wildlife(T,scene,api,h,area.block,area.bed);
 yield;
 const start=api.cover||api.camp.ridge?133:2;
 const lockReach=lockCamera();
 const shoulderHeight=(x,z,ray)=>max(villages.shoulder(x,z),port.shoulder(x,z),patrols.shoulder(x,z,ray));
 const cam=V(),player=V(0,h(0,start),start);
 scene.add(pilot.root);
 const cube=new T.BoxGeometry(),parts=[],lit=[],d=new T.Object3D(),color=new T.Color();
 const box=(x,y,z,w,b,l,c,yaw=0,roll=0,bright=false)=>{
   d.position.set(x,y,z);d.rotation.set(0,yaw,roll);d.scale.set(w,b,l);d.updateMatrix();
   (bright?lit:parts).push([d.matrix.clone(),c])
 };
 const light=(x,y,z,w,b,l,c)=>box(x,y,z,w,b,l,c,0,0,true);
 const ink=0x231821,white=0xffdf98;
 const [hx,hz]=places.house.pos,houseY=h(hx,hz);
 const shutter=homestead(T,scene,hx,houseY,hz,api.post.ready&&!api.has('coordinates'),box,light);
 function batch(list,parent){
   const o=new T.InstancedMesh(cube,list===lit?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshStandardMaterial({roughness:.8}),list.length);
   list.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,color.set(c))});
   if(parent===scene&&list!==lit)lampLight(o.material,hx,houseY,hz);
   o.castShadow=parent===scene&&list!==lit;o.receiveShadow=true;parent.add(o);list.length=0
 }
 batch(parts,scene);batch(lit,scene);
 const ship=new T.Group();scene.add(ship);
 // A long forked mail carrier with a dark keel, hangar windows and paired engines.
 for(let i=0;i<25;i++){
   const f=i/24,x=i-12,r=1.6+1.51*sin(f*PI);
   box(x,0,0,1.01,r*.94,r*2,0x413c43);
   box(x,.26,.12,1.02,.58,r*2+.09,i%6?0x8c7262:0x352426);
   box(x,-r*.47,0,1,.2,1.57,0x281925);
   if(i%3)light(x,-.13,r+.09,.73,.06,.03,white);
   if(i%5===0)box(x,r*.55,0,.13,.57,.12,ink)
 }
 for(const side of [-1,1]){
   for(let i=0;i<16;i++){
     const x=i*1.36-10,r=1.6+1.51*sin((x+12)*PI/24);
     box(x,r*.47,side*.89,1.31,.14,1.56,i%4?0x77695e:0x695b53);
     box(x,.47,side*(r+.08),1.26,.17,.15,0xbba385);
     box(x,-.38,side*(r+.04),1.27,.16,.16,0x241f28)
   }
   box(5,-.35,side*3.53,9,.83,1.06,0x312332);
   box(8,.34,side*3.53,3,1,1,0x5c4540);
   for(let i=0;i<8;i++)box(6.4+i*.48,.03,side*3.53,.23,1.48,1.41,i%2?ink:0x67594d);
   box(10.04,.04,side*3.53,.58,1.4,1.43,0x342e34);
   light(10.36,.04,side*3.53,.08,.82,1.09,0xff9153);
   light(10.42,.04,side*3.53,.05,.51,.78,0xffe7bc);
   for(let j=0;j<6;j++)box(4+j*.24,-.2,side*4.08,.12,.89,.21,0xab7359)
 }
 box(3,1.68,0,4.5,.76,2.37,0x322328);box(4,2.19,0,2.56,.51,1.67,0x614a42);
 light(3,1.81,1.21,3.71,.095,.09,white);
 batch(parts,ship);batch(lit,ship);ship.rotation.set(.22,-.62,.042);
 const stops=[...main,'house'].map((key,i)=>{
    const p=places[key],[x,z]=p.pos;
    const el=document.createElement('button');el.className='pin';el.hidden=true;
    el.innerHTML='<span>'+api.icons[p.icon]+p.name+'</span>';
    el.onclick=()=>key==='liner'?api.route(places.liner.name):api.go(key);api.markers.appendChild(el);
    return {key,p,x,z,el,point:V(x,h(x,z)+[10,15,12,8,5][i],z)}
 });
 const sortedStops=stops.slice(),usedX=new Float64Array(stops.length),usedY=new Float64Array(stops.length);
 let near=null,stall=0,zoom=false,beacon=api.camp.beacon;
 const flow=createFlow();
 const stake=new T.Group();
 box(0,.93,0,.074,2.28,.076,ink);light(0,2.1,0,.29,.39,.29,0x82ffcc);
 batch(parts,stake);batch(lit,stake);stake.visible=false;scene.add(stake);
 yield;
 let arrivedBySkiff=true;
 const orbital=flight(T,scene,camera,api,area,skiff,player,()=>{
    transit.orbit(0,stationSite,false);
    // A shuttle queue or a pump can be too narrow to park in. Step
    // back out where we boarded, facing the same way as at takeoff.
    ride=arrivedBySkiff;resetFlow(flow);
    trim=lean=heave=sink=pace=alt=rise=v=turn=dx=dz=look=tilt=roll=watch=bankView=riseView=0;pitch=-.109;player.y=h(player.x,player.z);
    hints();api.note('Back on the sand.',1.65)
 });
 const dayFog=scene.fog.color.clone(),nightFog=new T.Color(0x332b44),moodFog=new T.Color();
 const duneMoods={
   default:{twilight:0,moodWarm:0,sunY:surfaceSun[1],sunColor:0xffdeb2,sunIntensity:3.85,fillSky:0xdbdef0,fillGround:0xd39871,fillIntensity:1.28,fogColor:dayFog.getHex()},
   golden:{twilight:.24,moodWarm:.45,sunY:6.5,sunColor:0xffa85a,sunIntensity:3.65,fillSky:0x8fa7e0,fillGround:0xdc8854,fillIntensity:1.22,fogColor:0xd48e58},
   blue:{twilight:.70,moodWarm:-.25,sunY:4.5,sunColor:0x7c97d6,sunIntensity:1.45,fillSky:0x4b69ad,fillGround:0x664d62,fillIntensity:.95,fogColor:0x4d5478},
   night:{twilight:.92,moodWarm:-.35,sunY:14,sunColor:0x8fb2e8,sunIntensity:.95,fillSky:0x2b4075,fillGround:0x362a40,fillIntensity:.68,fogColor:0x1e253d}
 };
 let mood=duneMoods.default;
 function atmosphere(preset){
   const key=typeof preset==='string'?preset:(preset?.mode||preset?.id||'default');
   const base=duneMoods[key]||duneMoods.default;
   mood=preset&&typeof preset==='object'?{
     twilight:preset.twilight??base.twilight,
     moodWarm:preset.moodWarm??base.moodWarm,
     sunY:preset.sunY??base.sunY,
     sunColor:preset.sunColor??base.sunColor,
     sunIntensity:preset.sunIntensity??base.sunIntensity,
     fillSky:preset.fillSky??base.fillSky,
     fillGround:preset.fillGround??base.fillGround,
     fillIntensity:preset.fillIntensity??base.fillIntensity,
     fogColor:preset.fogColor??base.fogColor
   }:base;
   if(!orbital.active&&!transit.active)houseLight(heatTime)
 }
 function houseLight(time=0){
    if(orbital.active)return;
    const houseDusk=api.has('coordinates')?1-T.MathUtils.smoothstep(hypot(player.x-hx,player.z-hz),16,96):0;
    const storyDusk=max(houseDusk,villages.dusk||0);
    const dusk=max(storyDusk,mood.twilight);
    shutter(camera,houseDusk,time);
    area.sky.material.uniforms.twilight.value=dusk;
    area.moodWarm.value=mood.moodWarm;
    area.sunDir.set(surfaceSun[0],mood.sunY,surfaceSun[2]);
    area.sky.material.uniforms.lightAxis.value.copy(area.sunDir).normalize();
    area.sun.color.setHex(mood.sunColor);
    area.sun.intensity=mood.twilight>0?mood.sunIntensity*(mood.twilight>=.85?1:1-.8*storyDusk):3.85-3.08*dusk;
    area.fill.color.setHex(mood.fillSky);
    area.fill.groundColor.setHex(mood.fillGround);
    area.fill.intensity=mood.fillIntensity;
    moodFog.setHex(mood.fogColor);
    scene.fog.color.copy(moodFog).lerp(nightFog,storyDusk*(1-mood.twilight))
 }
 const groundShadow=contactShadows(T,scene,32,{tint:0x361e12,softness:3.0,lift:.025});
 const villageNames=['Ama','Stilgar','Tali','Rafi','Nim'],portNames=['Vell','Taro','Rook','Nila','Oren'];
 function updateGroundShadows(){
   groundShadow.begin();
   if(!orbital.active&&!transit.active&&!caught){
     if(ride&&skiff.root.visible){
       const shadowOp=.46*exp(-max(0,alt)*.58);
       groundShadow.add(player.x,surfaceY(player.x,player.z),player.z,1.25,2.25,heading,shadowOp)
     }else if(!ride&&pilot.root.visible){
       const shadowOp=.38*exp(-max(0,alt)*.7);
       groundShadow.add(player.x,surfaceY(player.x,player.z),player.z,.5,.5,walkYaw,shadowOp)
     }
     for(let i=0;i<villageNames.length;i++){
       const npc=villages.speaker(villageNames[i]);
       if(npc&&hypot(npc.x-player.x,npc.z-player.z)<72)groundShadow.add(npc.x,npc.y,npc.z,.48,.48,0,.4)
     }
     for(let i=0;i<portNames.length;i++){
       const npc=port.speaker(portNames[i]);
       if(npc&&hypot(npc.x-player.x,npc.z-player.z)<72)groundShadow.add(npc.x,npc.y,npc.z,.52,.52,0,.42)
     }
   }
   groundShadow.end()
 }
 function leaveMarket(){
    stopLinking();api.stopVoice();villages.leave();port.leave();
    restoreWalk();portrait=null;api.root.classList.remove('at-table')
 }
 function launch(i){
    if(orbital.active){orbital.target(i);return}
    leaveMarket();calling=false;arrivedBySkiff=ride;
    heading+=look;look=0;
    ride=true;pilot.root.visible=false;zoom=false;
    houseLight();orbital.begin(heading,i)
 }
 orbital.button.onclick=()=>{api.root.querySelector('#world').focus({preventScroll:true});action('launch')};
 function recover(){
    leaveMarket();squadron?.hide();danger=0;alert.hidden=true;worm.reset();resetFlow(flow);
    if(orbital.active)orbital.finish();
    player.set(0,h(0,2),2);ride=true;zoom=false;bankView=riseView=0;guard=near=crossed=null;
    trim=lean=heave=sink=look=heading=walkYaw=alt=v=dx=dz=pace=tilt=roll=turn=stall=watch=0;pitch=-.109;calling=false;
    hints();api.note('You’re back on the skiff.',1.7)
 }
 function items(){
   const moons=[['alba','Alba','The larger moon has broad, dark plains.'],['vesper','Vesper','Land on the ice and visit the weather station.']].map(([id,name,text],i)=>({
     id,name,icon:'orbit',description:api.has(id)?(i?'A chip of blue basalt from Vesper.':'A sliver of pearl-coloured rock from Alba.'):text,
     active:orbital.active&&orbital.targetIndex===i,action:orbital.active?'Set course':'Take off'
   }));
   moons.push({id:'station',name:stationSite.name,icon:'orbit',description:'TIE fighters patrol this airspace. Take the shuttle from Sunport if you want to get aboard.',
     active:orbital.active&&orbital.targetIndex===3,action:'Approach'});
   moons.push({id:'earth',name:'Solar system',icon:'orbit',description:'Jump to Earth. Open the star chart in flight to visit the other planets.',action:'Fly to Earth'});
   moons.push(...fieldItems(api));
   if(orbital.active)return [...moons,{id:'dunes',name:places.dunes.name,icon:'sun',description:'Fly back to where you took off.',action:'Return home'}];
   return [
    ...(api.has('sand-song')?[{id:'song',name:'Sand song',icon:'orbit',description:'Three notes from deep beneath the Singing Flats.',action:'Listen'}]:[]),
    ...(api.has('desert-chimes')?[{id:'chime',name:'Wind chime key',icon:'relay',description:'A brass tuning bar from the five dune cairns. Opens Saltwell’s lower water store.',action:'Sound'}]:[]),
    {id:'ride',name:'Sand skiff',model:skiff.root,icon:'ride',active:ride,description:'The couriers use these to cross the dunes. You can take yours to the moon.',action:ride?'Dismount':'Ride'},
    {id:'glass',name:'Field glasses',icon:'scope',active:zoom,description:api.mobile()?'Look for landmarks on the horizon. Open Inventory to put the glasses away.':'Press G to look through the glasses or put them away.',action:zoom?'Put away':'Look closer'},
    ...moons,
    {id:'stake',name:'Return beacon',icon:'relay',active:!!beacon,description:beacon?'Go back to the spot you marked and collect your beacon.':'Mark this spot with a green lamp so you can come back to it.',action:beacon?'Return':'Plant'},
   ]
 }
 function equip(id){
   if(id==='earth'){launch(4);return}
   if(id==='station'){launch(3);return}
   if(id==='alba'||id==='vesper'||id==='dunes'){launch(['alba','vesper','dunes'].indexOf(id));return}
   if(id==='song')sing();
   if(id==='chime'){api.foley('bell',.82);api.foley('deskBell',.56,0,.14)}
   if(id==='ride'){toggle();hints()}
   if(id==='glass')zoom=!zoom;
   if(id==='stake'){
     if(beacon){
       player.set(beacon.x,h(beacon.x,beacon.z),beacon.z);heading=beacon.heading;resetFlow(flow);
       turn=pace=dx=dz=look=alt=v=rise=heave=sink=roll=tilt=watch=trim=lean=0;calling=false;beacon=null;api.note('Beacon recovered.',2)
     }else{
       beacon={x:player.x,z:player.z,heading};stake.position.set(player.x,h(player.x,player.z),player.z);api.note('To come back here, choose Return on the beacon in your pack.',2.5)
     }
     api.camp.beacon=beacon;stake.visible=!!beacon;api.foley(beacon?'stake':'carKeys',.81)
   }
 }
 const air={lee:0,rotor:0,pan:0};
 function listen(){
   const dx=well.x-6.4-player.x,dz=well.z-2.4-player.z;
   const right=camera.matrixWorld.elements,range=hypot(dx,dz);
   air.lee=shelter(player.x,player.z);
   air.rotor=1-T.MathUtils.smoothstep(range,1,20);
   air.pan=.75*(right[0]*dx+right[2]*dz)/max(1,range);
   return air
 }
 function listener(name){
   const source=port.speaker(name)||villages.speaker(name);
   const {x,z}=player,deck=orbital.active?'flight':transit.active?'boarding':'sand';
   if(!source)return {x,z,deck};
   const dx=source.x-x,dz=source.z-z,right=camera.matrixWorld.elements;
   return {x,z,deck,range:hypot(dx,dz),pan:.78*(right[0]*dx+right[2]*dz)/max(1,hypot(dx,dz))}
 }
 function chart(){
    const points=stops.filter(s=>s.key!=='house'||api.has('house')||api.post.ready).map(s=>({x:s.x,z:s.z,name:s.p.name,icon:s.p.icon}));
    points.push(...villages.points,...chimes.points);
    points.push({name:"High Dunes",x:0,z:133,icon:"sun"});
    points.push({name:"The Singing Flats",x:-81,z:-45,icon:"orbit"});
    if(beacon)points.push({x:beacon.x,z:beacon.z,name:'Beacon',icon:'relay'});
    return {hide:orbital.active||!!portrait,x:player.x,z:player.z,yaw:heading+look,speed:ride?Math.round(abs(pace)*3.6):null,points}
 }

 function hints(){
   api.vehicle(ride?'Dismount':'Ride skiff',ride?places.dunes.keys:'WASD walk  ·  Shift run  ·  E interact')
 }
 const shoulder=V();
 let bankView=0,riseView=0;
 let heave=0,sink=0,roll=0,watch=0,calling=false,trim=0,lean=0,brush=0;
 let rise=0,introAngle=0,ride=true,heading=0,turn=0,look=0,pitch=-.109,walkYaw=0,pace=0,alt=0,v=0,tilt=0,dx=0,dz=0;
 function toggle(){
    ride=!ride;pace=turn=rise=dx=dz=heave=sink=trim=lean=0;resetFlow(flow);
    if(!ride){heading+=look;look=0;walkYaw=heading}
 }
 function jump(){if(alt===0&&v===0)v=(ride?7.5:6.6)+clamp(rise,-3,4)}
 function canCall(){return !calling&&!alt&&!v&&worm.canCall(player)}
 function smoothRidge(z){return T.MathUtils.smoothstep(z,61,119)}
 function arcTime(seconds){return T.MathUtils.smoothstep(seconds,0,2)*(1-T.MathUtils.smoothstep(seconds,4.8,6.8))}
 function glance(arc){
   return api.motion.amount?.158*api.motion.amount*arc:watch?.126:0
 }
 // The shot belongs to a conversation, never to a direction of travel.
 // Keep the usual view underneath it so a step, drag or jump gives the
 // original heading and lens back, even after talking from a skiff.
 let portrait=null;
 const walkEye=V(),walkFacing=new T.Quaternion();
 function restoreWalk(){
   scene.userData.focusAmount=0;
   if(portrait?.walkFov==null)return;
   camera.position.copy(walkEye);camera.quaternion.copy(walkFacing);
   camera.fov=portrait.walkFov;camera.updateProjectionMatrix()
 }
 function framePerson(actor){
   if(!actor||!actor.name)return;
   if(actor.name==='Ama')zoom=false;
   if(zoom)return;
   const from=Math.atan2(player.x-actor.x,player.z-actor.z);
   const side=sin(from-heading)>=0?1:-1;
   const range=actor.alien?2.08:1.29;
   const clear=(angle,r)=>{
     const x=sin(angle),z=cos(angle);
     for(let d=.51;d<r+.19;d+=.12){
       if(area.block(actor.x+x*d,actor.z+z*d))return false
     }
     return true
   };
   // Try each side of a post before tightening the shot. The wheel
   // at Saltwell always shows its tap through the open side of the frame.
   let angle;
   if(actor.bed||actor.name==='Ama'&&villages.drinking)angle=0;
   else if(actor.cistern)angle=PI;
   else if(actor.pump)angle=PI+.19;
   else for(const turn of [-.24,.24,-.53,.53,-.84,.84,0,-1.14,1.14]){
     const a=from+turn*side;
     if(clear(a,range)){angle=a;break}
   }
   if(angle==null)return;
   restoreWalk();portrait={...actor,angle,side,age:0};
   pace=dx=dz=0
 }
 function portraitView(dt){
   const a=portrait,narrow=camera.aspect<.86;
   const motion=api.reduced?0:api.motion.amount;
   a.age+=dt;
   const eye=a.y+a.height,alien=a.alien,chart=a.name==='Taro'&&!narrow;
   const r=(alien?(narrow?2.08:1.84):(narrow?1.27:1.143))+.083*motion*exp(-a.age*1.7);
   const look=(narrow?.021:alien?.154:.104)*a.side;
   const offset=sin(a.angle),across=cos(a.angle);
   const atTea=a.name==='Ama'&&(villages.pouring||villages.teaReady);
   const sip=atTea?villages.drinking:0;
   if(!alien&&!a.bed&&!a.cistern&&!a.pump&&!port.knocking){
     scene.userData.focusDepth=r-.105;
     scene.userData.focusAmount=.93
   }
   const pour=atTea&&!sip?villages.pouring:0;
   const belt=a.name==='Rafi'&&api.spokenLine.startsWith('I’ve got')?(motion?T.MathUtils.smoothstep(api.spokenTime('Rafi'),1.27,2.24):1):0;
   const x=a.x+offset*r,z=a.z+across*r;
   const X=a.x+across*look,Z=a.z-offset*look;
   const y=eye+(alien?.045:.025),Y=eye-(chart?.537:narrow?alien?.045:.01:alien?.14:.079);
   let fov=(chart?61:narrow?alien?61:52:alien?47:37);
   walkEye.copy(camera.position);walkFacing.copy(camera.quaternion);a.walkFov=camera.fov;
   if(a.name==='Rook'&&port.knocking){
     const p=port.crate;
     const retreat=narrow?max(0,.79/max(.36,camera.aspect)-1.04):0;
     camera.position.set(sx+p.x+.48+.33*retreat,p.y+.79+.12*retreat,sz+p.z+1.53+retreat);
     camera.lookAt(sx+p.x+(narrow?.034:0),p.y+.58,sz+p.z+.49);fov=narrow?64:42
   }else if(a.bed){
     const age=motion*T.MathUtils.smoothstep(a.age,.49,1.6);
     camera.position.set(a.x+(narrow?.062:.355)-.13*age,a.y+1.86-.024*age,a.z+(narrow?1.677:1.78));
     camera.lookAt(a.x-.08*age,a.y+(narrow?1.65-.12*age:1.598-.162*age),a.z);fov=narrow?53:42
   }else if(a.cistern){
     const glide=motion*T.MathUtils.smoothstep(a.age,.35,2.4);
     camera.position.set(a.x+(narrow?-.05:-.26)+.42*glide,a.y+1.77-.04*glide,a.z-(narrow?1.64:1.72));
     camera.lookAt(a.x+.06*glide,a.y+1.58-.03*glide,a.z);fov=narrow?55:44
   }else if(a.pump){
     camera.position.set(a.x-.47,a.y+1.91,a.z-2.44);
     camera.lookAt(a.x,a.y+1.83,a.z);fov=narrow?58:52
   }else if(belt){
     camera.position.set(x+offset*.09*belt,y-.63*belt,z+across*.09*belt);
     camera.lookAt(X-(across*(look+.126))*belt,Y+(a.y+(narrow?1.013:.783)-Y)*belt,Z+(offset*(look+.126))*belt);
     fov+=belt*7
   }else if(atTea){
     // Follow the kettle down to the rim. Leave the cup and the stained
     // corner of the paper in view while the player decides when to drink.
     const wide=motion?beat(pour,0,.52):1;
     const detail=pour?(motion?beat(pour,.63,1.375):1):1;
     const settle=pour&&motion?beat(pour,2.21,3.34):1;
     const read=sip?(motion?beat(sip,.46,1.51)-beat(sip,2.47,3.386):1):0;
     const mix=(left,right,t)=>left+(right-left)*t;
     const aim=(start,open,onLip,table,note)=>mix(mix(start,open,wide),mix(mix(onLip,table,settle),note,read),detail);
     camera.position.set(a.x+aim(x-a.x,narrow?.286:.218,1.007,.856,.729),
       a.y+aim(y-a.y,1.662,1.223,1.4,1.16),a.z+aim(z-a.z,narrow?2.14:1.94,1.024,1.129,.675));
     camera.lookAt(a.x+aim(X-a.x,narrow?.314:.423,narrow?.766:.715,narrow?.719:.645,.791),
       a.y+aim(Y-a.y,1.183,.872,.865,.741),a.z+aim(Z-a.z,.302,.409,.457,.405));
     scene.userData.focusDepth=aim(r-.105,narrow?1.9:1.7,.674,.841,.493);
     const passing=motion?(beat(sip,.71,1.02)-beat(sip,1.12,1.41))+(beat(sip,2.46,2.71)-beat(sip,2.83,3.22)):0;
     scene.userData.focusAmount=aim(.93,.61,1.05,.87,.72)*(1-.8*passing);
     fov=aim(fov,narrow?65:49,narrow?53:35,narrow?56:34,narrow?59:34)
   }else{
     camera.position.set(x,y,z);camera.lookAt(X,Y,Z)
   }
   if(abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
   pilot.root.visible=skiff.root.visible=false
 }
 function rideCamera(dt,t,input){
   const {z,x,lookX,lookY,boost}=input,still=api.cover;
   const before=pace;
   const follow=k=>1-exp(-dt*k);
   if(ride){
     turn+=(x-turn)*follow(10);
     // The lift engines work harder uphill. Keep the slow reverse gear
     // predictable at the outer boundary and on the flat landing strip.
     const grade=clamp(tilt,-.42,.48);
     const target=alt?pace:targetSkiffSpeed(flow,z,grade,boost);
     pace+=(target-pace)*follow(target*pace<0?11:z===0?4.6:3.6);
     heading-=turn*dt*(pace<-.5?-1:1)*(1.42+1.04/(1+abs(pace)*.21));
     look-=lookX*.0046;
     if(!lookX&&(z||x)){
       const a=Math.atan2(sin(look),cos(look));heading+=a*follow(5.8);look=a*exp(-5.8*dt)
     }
     const sway=turn*min(1,abs(pace)/21)*.12;
     dx=-sin(heading+sway)*pace;dz=-cos(heading+sway)*pace
   }else{
     heading-=lookX*.005;
     const ux=x*cos(heading)-z*sin(heading),uz=-z*cos(heading)-x*sin(heading);
     const grade=surfaceY(player.x+ux,player.z+uz)-surfaceY(player.x,player.z);
     const run=(boost?8:4.7)*(1-clamp(grade,-.22,.51)*.62),k=run/max(1,hypot(x,z));
     const grip=follow(alt>0?2.6:14);
     dx+=(k*ux-dx)*grip;
     dz+=(k*uz-dz)*grip;
     pace=hypot(dx,dz);
     if(pace>.1){const a=Math.atan2(-dx,-dz)-walkYaw;walkYaw+=Math.atan2(sin(a),cos(a))*follow(18)}
   }
   if(portrait){
     restoreWalk();
     if(x||z||lookX||lookY||input.jump||portrait.cancel||zoom){
       villages.putDown();portrait=null
     }else if(!api.speaking&&!villages.pouring&&!villages.filling&&!villages.checking&&!port.knocking&&
       !(portrait.name==='Ama'&&villages.teaReady))portrait=null;
     else{
       const yaw=Math.atan2(player.x-portrait.x,player.z-portrait.z);
       walkYaw+=Math.atan2(sin(yaw-walkYaw),cos(yaw-walkYaw))*follow(11)
     }
   }
   pitch=clamp(pitch-lookY*.0033,-.81,.28);
   // Deep sand slows outward motion, leaving the full warning time to turn.
   const softness=q=>clamp((rim-6-abs(q))/31,0,1);
   if(dx*player.x>0)dx*=softness(player.x);
   if(dz*player.z>0)dz*=softness(player.z);
   const dist=hypot(dx,dz)*dt,sub=1+Math.floor(dist/.29);
   const ox=player.x,oz=player.z;
   for(let n=0;n<sub;n++){
     const nx=player.x+dx*dt/sub,nz=player.z+dz*dt/sub;
     const side=slideOrchard(player.x,player.z,nx);
     if(!blocked(nx,side)){
       player.x=nx;
       player.z=side
     }
     if(!blocked(player.x,nz))player.z=nz;
   }
   // A glancing strike slides. A dead-on one steers toward the closest clear exit.
   // Settle the skiff against this frame's animal before probing the sand.
   worm(dt,t,player,heading+look);
   brush=max(0,brush-dt);
   const px0=player.x,pz0=player.z;
   const touch=dt&&!still&&worm.separate(player,surfaceY(px0,pz0)+alt,heading,ride,blocked);
   if(touch){
     const length=hypot(player.x-px0,player.z-pz0);
     const nx=(player.x-px0)/length,nz=(player.z-pz0)/length;
     const into=max(0,-dx*nx-dz*nz);
     dx+=nx*into;dz+=nz*into;
     if(ride){
       const dir=pace<0?-1:1;
       pace=dir*min(abs(pace),hypot(dx,dz));
       if(!brush&&(into>1.2||length>.055)){
         const weight=clamp(max(into,length/dt)/19,.18,1);
         const side=sin(heading)*nz-cos(heading)*nx;
         heading+=dir*side*weight*.38;
         lean-=side*weight*.86;
         sink-=weight*3.6;trim-=dir*weight*.096;
         api.foley('skiffBrush',.26+.82*weight,.86*side);
         area.press(player.x,player.z,t,weight)
       }
     }else pace=hypot(dx,dz);
     brush=.38
   }
   const lost=!touch&&ride&&z&&dist>.012&&hypot(player.x-ox,player.z-oz)<dist*.41;
   if(lost){
     stall+=dt;
     if(stall>.12){
       const side=x>0?-1:1;
       outer:for(let a0=0;a0<escapeArcs.length;a0++)for(let d0=0;d0<2;d0++){
         const arc=escapeArcs[a0],dir=d0?-side:side;
         const a=heading+dir*arc,step=z>0?1:-1;
         let ok=true;
         for(let r0=0;r0<escapeRadii.length;r0++){
           const r=escapeRadii[r0];
           if(blocked(player.x-sin(a)*r*step,player.z-cos(a)*r*step)){ok=false;break}
         }
         if(ok){
           heading+=dir*min(arc,dt*5.6);break outer
         }
       }
     }
     pace*=exp(-dt*3.6)
   }else stall=0;
   if(watch&&(lookX||lookY||zoom)){
     pitch=min(.28,pitch+glance(arcTime(watch)));
     if(ride)look+=bankView;else heading+=bankView;
     bankView=0;
     watch=0
   }
   watch=max(0,watch-dt*(x||z?4:1));
   const breach=arcTime(watch);
   // Frame the crossing through the chase camera. The nose enters from
   // one edge on narrow screens. Keep the skiff and the slope below it.
   let attention=0,pan=0;
   if(watch&&worm.breach(shoulder,api.motion.amount*(camera.aspect<.87?.79:.48))){
     const offset=Math.atan2(player.x-shoulder.x,player.z-shoulder.z)-heading-look;
     const delta=Math.atan2(sin(offset-bankView),cos(offset-bankView));
     const take=T.MathUtils.smoothstep(watch,0,1.48);
     pan=(bankView+delta)*take;
     if(!api.motion.amount){
       // One static view when the chosen lane lies outside the lens.
       if(watch>6.71&&abs(delta)>(camera.aspect<.87?.065:.23))bankView+=delta;
       pan=bankView
     }
   }else if(ride&&api.motion.amount&&worm.sighting(shoulder,lookX||lookY||zoom)){
     const u=player.x-shoulder.x,w=player.z-shoulder.z;
     const a=heading+look,depth=u*sin(a)+w*cos(a);
     const offset=Math.atan2(u*cos(a)-w*sin(a),depth);
     attention=api.motion.amount*T.MathUtils.smoothstep(depth,2,15)*(1-T.MathUtils.smoothstep(abs(offset),.46,.93));
     pan=attention*clamp(offset,-.38,.38)*(camera.aspect<.87?.81:.27)
   }
   bankView+=(pan-bankView)*(api.motion.amount?follow(watch?4.7:3.7):1);
   riseView+=(attention-riseView)*follow(4.1);
   const fov=zoom?27:(lens(camera.aspect))+api.motion.speed*(abs(pace)*.35+4.5*flow.airView+6*breach+12*riseView);
   if(abs(fov-camera.fov)>.025){
     camera.fov+=(fov-camera.fov)*(api.motion.speed?follow(8):1);
     camera.updateProjectionMatrix()
   }
   const floorY=surfaceY(player.x,player.z);
   // A jump is ballistic in world space. Carry the launch slope into the
   // arc and measure impact against the moving ground under the rider.
   if(dt>0){
     const climb=(floorY-surfaceY(ox,oz))/dt;
     if(ride&&!alt&&!v&&abs(pace)>10.5&&rise>.55){
       // One mesh triangle can have a steep edge. Only release the
       // suspension if the flight path also clears the next two metres.
       const ahead=2/abs(pace);
       const crest=surfaceY(player.x+dx*ahead,player.z+dz*ahead);
       const launchV=crestLaunch({pace,rise,climb,floorY,crestAheadY:crest,ahead,dt,boost});
       if(launchV>0){
         v=launchV;alt=.001;flow.launchSpeed=abs(pace);flow.justLaunched=true;
         if(launchV>2.4)api.foley('swish',.26+min(.48,launchV/14))
       }
     }
     if(alt>0||v>0){
       const gravity=ride?24:18;
       alt=player.y+(v-.5*gravity*dt)*dt-floorY;v-=gravity*dt;
       const ceiling=max(.04,headroom(player.x,player.z)-floorY-(ride?2.29:1.81));
       if(alt>ceiling){alt=ceiling;v=min(0,v)}
       if(alt<=0){
         const td=landingFlow(flow,{pace,v,climb,boost});
         if(ride){
           sink-=td.sinkImpulse;
           if(td.clean){
             pace=td.nextPace;
             api.foley('draft',.34+.46*td.match);
             if(td.hit>.16||calling)api.foley('skiffLand',.28+td.hit*.58)
           }else if(td.hit>.21||calling){
             api.foley('skiffLand',.35+td.hit*.79)
           }
         }
         if(calling||td.burst>.21){
           const fast=ride&&abs(pace)>6;
           area.press(player.x,player.z,t,calling?1.4:td.burst,fast?-sin(heading):undefined,fast?-cos(heading):undefined)
         }
         if(calling){worm.summon(player,heading+look);calling=false;watch=6.8}
         alt=v=0
       }
     }
     // When the grade changes the ducts move before the suspended load.
     // Integrate the spring in short steps even on a long phone frame.
     if(ride){
       stepAir(flow,{alt,v,turn,pace,dt,reduced:api.reduced});
       const acceleration=clamp((pace-before)/dt,-33,33);
       trim+=(acceleration*.0029-trim)*follow(7.5);
       lean+=(turn*clamp(pace/21,-1,1)-lean)*follow(6.8);
       if(!alt&&!v)sink-=clamp(climb-rise,-6,6)*.18;
       const n=Math.ceil(dt*120),step=dt/n;
       for(let i=0;i<n;i++){
         sink-=(heave*158+sink*14)*step;heave+=sink*step
       }
     }
     if(!alt)rise=clamp(climb,-9,9)
   }
   player.y=floorY+alt;
   const {x:px,y:py,z:pz}=player,forwardX=-sin(heading),forwardZ=-cos(heading);
   skiff.root.visible=ride;pilot.root.visible=!ride;
   if(ride){
     // Probe both ducts at the nose and tail. Let the suspension follow
     // the cross-slope and lift the low corner before it cuts into sand.
     const bed=(f,r)=>surfaceY(px+forwardX*f-forwardZ*r,pz+forwardZ*f+forwardX*r)-py;
     const fl=bed(1.14,-.72),fr=bed(1.14,.72),bl=bed(-1.14,-.72),br=bed(-1.14,.72);
     const slope=clamp(Math.atan((fl+fr-bl-br)/4.56),-.56,.56);
     const camber=clamp(Math.atan((fr+br-fl-bl)/2.88),-.48,.48);
     const inAir=T.MathUtils.smoothstep(alt+min(0,v)*.14,.08,.98);
     const settle=dt?follow(14):1;
     tilt+=((1-inAir)*slope*.9+inAir*clamp(v*.043,-.46,.42)-tilt)*settle;
     roll+=((1-inAir)*camber*.84+inAir*flow.airBank-roll)*settle;
     const pitch=tilt+.18*heave+trim,bank=roll-lean*.16;
     const nose=sin(pitch)*1.14,right=sin(bank)*.72;
     const clearance=max(fl-nose+right,fr-nose-right,bl+nose+right,br+nose-right)-.24;
     skiff.root.position.copy(player);skiff.root.position.y+=max(heave,clearance);
     skiff.root.rotation.set(pitch,heading,bank,'YXZ');skiff.update(dt,t,pace,turn,trim,heave,inAir)
   }else{
     pilot.root.position.copy(player);pilot.root.rotation.y=walkYaw;pilot.update(dt,t,pace,alt,v)
   }
   const yaw=heading+look+bankView;
   const highDune=smoothRidge(pz);
   const range=highDune*(ride?4:1.5)+(ride?8:5.45)+(camera.aspect<.93?1.15:0)+api.motion.speed*abs(pace)*.037;
   const targetY=py+(ride?2.37+(api.motion.impacts?1.14*heave:0)+(api.motion.amount?.48*flow.airView:0):1.79)+highDune*.92;
   const actual=lockReach(px,pz,targetY,pitch,yaw,range,cameraWall,dt,worm.occludes);
   cam.x=px+sin(yaw)*actual;cam.z=pz+cos(yaw)*actual;
   const ideal=targetY-sin(pitch)*actual;
   const floor=clearView(px,pz,py,targetY,yaw,actual,surfaceY,shoulderHeight);
   cam.y=max(ideal,floor);
   if(dt===0||still)camera.position.y=cam.y;
   camera.position.x=cam.x;camera.position.z=cam.z;
   camera.position.y=max(floor,camera.position.y+(cam.y-camera.position.y)*follow(15));
   camera.position.y=min(camera.position.y,headroom(cam.x,cam.z));
   if(still&&!api.reduced)camera.position.y+=.03*sin(t*.7);
   const up=clamp(Math.atan2(ideal-camera.position.y,max(actual,1.25)),-.88,.32);
   const offset=still?(camera.aspect>1.05?((viewH||api.root.clientHeight)<470?.45:.178):.105):0;
   introAngle+=(offset-introAngle)*(still||dt===0?1:follow(4.5));
   // Glance up for the breach only while watching. Dragging transfers
   // the current view to manual control without a snap back to the dunes.
   camera.rotation.set(pitch+up+introAngle*.15+glance(breach)+riseView*.26,yaw+introAngle,api.motion.amount*(lean*.032-flow.airBank*.065),'YXZ');
   if(ride&&(actual<2.15||zoom))skiff.root.visible=false;
   if(!ride&&(actual<1||zoom))pilot.root.visible=false;
   if(portrait)portraitView(dt);
   api.root.classList.toggle('at-table',portrait?.name==='Ama'&&!!(villages.pouring||villages.teaReady));

 }
 hints();
 if(saved){
   player.set(saved.x,h(saved.x,saved.z),saved.z);heading=walkYaw=saved.heading+PI;ride=saved.ride;hints();
 }
 if(beacon){stake.visible=true;stake.position.set(beacon.x,h(beacon.x,beacon.z),beacon.z)}
 const ndc=V();
 let crossed,guard=saved?api.arrival?.from||saved.crossed||stops.find(s=>hypot(s.x-player.x,s.z-player.z)<6.5)?.key:null;
 if(!api.arrival?.earthReturn&&(api.arrival||saved?.crossed)&&border[guard])arrive(api.arrival);
 function arrive(info){
   if(info?.crossed)guard=info.crossed;
   const g=border[guard],out=turnout(guard,info?.lane??saved?.lane);
   player.x=out.x;player.z=out.z;
   player.y=h(player.x,player.z);heading=walkYaw=g.heading+PI;
   ride=info?.ride??saved?.ride??true;pace=ride?min(21,info?.speed||0):0;hints()
 }
 let prepared=null;
 function approach(dt){
   let candidate=null;
   for(const s of stops){
     const g=border[s.key];
     if(g?.pass&&s.d<(prepared===s.key?109:91))candidate=s.key;
     if(s.key===guard){
       if(g?coords(s.key,player.x,player.z).z>g.depth+1.5:s.d>3.4)guard=null;else continue
     }
     if(dt<=0||s.d>(g?97:s.key==='liner'?3.2:2.15))continue;
     const info={ride,speed:abs(pace)};
     if(g){
       const p=coords(s.key,player.x,player.z);
       if(p.z>g.depth+1.1||p.z<g.depth-14||abs(p.x)>g.halfWidth)continue;
       info.lane=p.x;info.z=p.z;crossed=s.key
     }
     if(s.key==='liner'){
       // The queue and Nila stand beside the ramp. Cross down its centre
       // to board automatically. Walking along either side stays in town.
       if(abs(player.x-sx)>1.51||player.z<sz-1)continue;
       board(info)
     }else api.cross(s.key,info);
     return
   }
   prepared=candidate;
   if(candidate)api.prepare(candidate,{ride,speed:abs(pace)});
   else api.discardNext()
 }
 const alert=document.createElement('div');alert.id='boundary';alert.hidden=true;
 alert.setAttribute('role','status');
 const film=lossCard();film.hidden=true;
 const world=api.root.querySelector('#world'),fade=api.root.querySelector('#transition');
 let squadron=null,danger=0,caught='',customs=null,loss=0,clock=0;
 function impact(dt,space){
   if(!loss){
     film.hidden=false;api.foley('loss');
     film.querySelector('span').textContent=space?'Orbital patrol · Arrakis':'Deep sand · Arrakis'
   }
   loss+=dt;
   const dim=clamp(loss/.39,0,1),show=clamp((loss-.32)*6.4,0,1);
   const end=clamp((loss-(api.reduced?.98:2.57))*2.68,0,1);
   film.style.opacity=String(1-end);
   film.firstChild.style.opacity=String(show);
   fade.style.opacity=String(end);
   if(!api.motion.impacts){world.style.filter='grayscale(1)';return}
   // The simulation continues in slow motion while the lens rises away from the hit.
   const push=1-exp(-loss*1.53);
   camera.translateY(push*(space?2.6:4.8));camera.translateZ(push*(space?2.9:4.2));
   camera.rotateX(-push*(space?.128:.205));camera.rotateZ(push*(space?-.179:.16));
   world.style.filter='grayscale('+dim+') contrast('+(1+dim*.39)+') brightness('+(1.26-dim*.42)+')';
   film.firstChild.style.transform='scale('+(1+.12*(1-show))+')'
 }
 function edge(dt,space){
   const distance=max(abs(player.x),abs(player.z));
   const local=space&&!orbital.escortedAway&&orbital.position.distanceTo(stationSite)<stationSite.airspace;
   const out=space?orbital.outside||local:distance>rim-47;
   if(!local)squadron?.hide();
   if(!out){
     if(danger){alert.hidden=true;danger=0;api.note(space?'Back in range.':'Back on safe ground.',1.7)}
     return
   }
   if(!danger){api.note('');api.foley('warning');alert.hidden=false}
   danger+=dt;
   const left=(space?5:4)-danger;
   if(local){
     squadron??=interceptors(T,scene,transit.fighter,stationSite,api.foley);
     squadron.approach(orbital.position,danger)
   }
   const message=local?'TIE fighters inbound. '+(api.mobile()?(orbital.targetIndex===3?'Tap Fly to Alba.':'Tap Resume course.'):'Press E to escape.'):space?(api.mobile()?'Tap Resume course to avoid patrol.':'Press E to avoid patrol.'):'Turn back before the worm gets you.';
   const text=message+'  '+Math.max(0,Math.ceil(left))+' s';
   if(alert.textContent!==text)alert.textContent=text;
   if(api.motion.impacts){
     const force=.024*min(1,danger/3);
     if(!space)camera.position.y+=force*sin(danger*41);
     camera.rotateZ(force*.25*sin(danger*29))
   }
   if(left>0)return;
   caught=space?'patrol':'worm';alert.hidden=true;danger=0;
   api.clear();api.root.classList.add('caught');api.discardNext();
   if(space){
     orbital.intercept();
     customs??=patrol(T,scene,camera,api,skiff);customs.start(local?squadron:null)
   }else{
     zoom=false;camera.fov=lens(camera.aspect);camera.updateProjectionMatrix()
   }
 }
 const orbitEye=V(),orbitAxis=new T.Quaternion();
 function capture(dt,t){
   const space=caught==='patrol',step=loss?dt*(api.reduced?.25:.14):dt;
   if(!clock)clock=t;
   else clock+=step;
   if(space)transit.orbit(clock,stationSite,true);
   else area.update(step,clock,player,false,api.reduced);
   // Restore the shot before each frame. The worm animates its camera independently.
   if(space&&loss){camera.position.copy(orbitEye);camera.quaternion.copy(orbitAxis)}
   const age=space?customs.frame(step):worm.eat(step,clock,player,heading+look,camera);
   if(space&&!loss){orbitEye.copy(camera.position);orbitAxis.copy(camera.quaternion)}
   if(!space&&age>=2.04)skiff.root.visible=pilot.root.visible=false;
   if(age>=(space?2:2.04))impact(dt,space);
   if(loss<(api.reduced?1.36:2.95))return;
   loss=clock=0;film.hidden=true;world.style.filter='';film.firstChild.style.transform='';
   fade.style.opacity='0';
   if(!api.reduced)fade.animate([{opacity:1},{opacity:0}],{duration:390,easing:'ease-out'});
   if(space){customs.stop();squadron?.hide();orbital.finish()}
   api.root.classList.remove('caught');
   alert.hidden=true;alert.style.opacity='';caught='';api.clear();
   recover();player.set(0,h(0,133),133);guard=near=null;crossed=null;rise=0;
   api.note(space?'The patrol sent you back to the dunes with all your stamps.':'The worm spat your bag back out. Your stamps are safe.',4)
 }
 function update(dt,t,input){
   heatTime=t;
   if(transit.active){groundShadow.begin();groundShadow.end();skyLife.root.visible=false;transit.update(dt);return}
   if(caught){groundShadow.begin();groundShadow.end();capture(dt,t);if(caught)return;dt=0}
   if(orbital.active){
     groundShadow.begin();groundShadow.end();
     orbital.update(dt,t,input);
     skyLife.update(dt,t,player,area.space.value);
     if(orbital.active){
       if(orbital.distant||orbital.lost){transit.orbit(t,stationSite,false);squadron?.hide();danger=0;alert.hidden=true;return}
       transit.orbit(t,stationSite,area.space.value>=.995);
       edge(dt,true);return
     }
     dt=0
   }
   rideCamera(dt,t,input);
   if(!api.cover){edge(dt,false);if(caught)return}
   houseLight(api.reduced?0:t);
   if(!ride)for(const step of pilot.contacts){
     const level=villages.rockTop(step.x,step.z);
     step.rock=level>-Infinity&&level>surfaceY(step.x,step.z)+.018;
     if(dt>0&&step.impact)api.foley?.(step.rock?'stone':underfoot(step.x,step.z),step.weight)
   }
   area.update(dt,t,player,ride,api.reduced,ride?null:pilot.contacts);
   const low=ride&&alt<2.1&&!api.reduced&&!api.cover;
   const wakeVx=low?dx:0,wakeVz=low?dz:0;
   port.update(dt,t,player,ride,wakeVx,wakeVz);
   patrols.update(dt,t,player,ride,wakeVx,wakeVz);
   const local=villages.update(dt,t,player,ride,ride?skiff.root:pilot.root,worm.tremor,wakeVx,wakeVz);
   updateGroundShadows();
   chimes.update(dt,t,player,camera,ride,wakeVx,wakeVz);
   skyLife.update(dt,t,player,area.space.value);
   const sec=api.reduced?0:t;
   ship.scale.setScalar(.46);ship.position.set(sx-21+3.2*sin(sec*.14),18+.56*sin(sec*.48),sz-15+2.3*cos(sec*.14));
   ship.rotation.z=.042+.024*cos(sec*.14);
   if(api.cover)return;
   const w=viewW||(viewW=api.root.clientWidth),H=viewH||(viewH=api.root.clientHeight);
   if(!portrait)camera.updateMatrixWorld();
   let best=6.4;near=null;
   for(let i=0;i<stops.length;i++){
     const stop=stops[i];
     stop.d=hypot(stop.x-player.x,stop.z-player.z);
     if(stop.d<best){best=stop.d;near=stop}
   }
   approach(dt);
   sortedStops.sort((a,b)=>a.d-b.d);
   let usedCount=0;
   for(let i=0;i<sortedStops.length;i++){
     const s=sortedStops[i],el=s.el;
     let show=false,x=0,y=0;
     if(!portrait){
       if(border[s.key])s.point.y=h(s.x,s.z)+.087*s.d+6;
       if(!(s.d>93||s===near||s.key===guard||s.key==='house'&&s.d>24&&!api.has('house')&&!api.post.ready)){
         ndc.copy(s.point).project(camera);
         if(ndc.z<=1&&ndc.z>=0){
           x=Math.round((ndc.x+1)*w*.5);y=Math.round((1-ndc.y)*H*.5);
           if(!(x<65||x>w-65||y<134||y>H-88)){
             let overlap=false;
             for(let u=0;u<usedCount;u++){
               if(abs(x-usedX[u])<155&&abs(y-usedY[u])<55){overlap=true;break}
             }
             if(!overlap){usedX[usedCount]=x;usedY[usedCount]=y;usedCount++;show=true}
           }
         }
       }
     }
     if(show){
       if(s.lx!==x){el.style.left=x+'px';s.lx=x}
       if(s.ly!==y){el.style.top=y+'px';s.ly=y}
     }
     if(s.shown!==show){el.hidden=!show;s.shown=show}
   }
   tape.update(dt,heatTime,player.x,player.y,player.z,ride?heading:walkYaw);
   api.prompt(api.speaking||villages.pouring||port.knocking?'':patrols.prompt||port.prompt||(near?near.p.label:local||chimes.prompt||tape.prompt||(canCall()?'Call the worm':'')))
 }
 function action(cmd,tap){
   if(transit.active){if(['use','jump','primary'].includes(cmd))transit.dock();return}
   if(orbital.active){orbital.command(cmd,tap);return}
   if(cmd==='launch'){launch(0);return}
   if(cmd==='switch'){toggle();hints();if(portrait)portrait.cancel=true}
   if(cmd==='jump')jump();
   if(cmd==='tool')equip('glass');
   if(cmd==='use'&&(api.speaking||villages.pouring||port.knocking))return;
   if(cmd==='use'&&!patrols.use()){
     if(port.use())framePerson(port.focus);
     else if(near?.key==='liner')board({ride,speed:0});
     else if(near)api.cross(near.key,{ride,speed:0});
     else if(villages.use()){
       if(!portrait?.pump||!villages.filling)framePerson(villages.focus)
     }else if(chimes.use(heatTime))return;
     else if(tape.use())return;
     else if(canCall()){calling=true;v=ride?4.9:3.6}
   }
 }
 let viewW=0,viewH=0;
 function resize(){viewW=api.root.clientWidth;viewH=api.root.clientHeight}
 // The previous area owns the controls until the fade ends. A parked
 // flight keeps these same elements across the walk on Alba.
 function mount(){
   resize();
   // A map shortcut can be chosen after the race has built this scene.
   if(api.camp.ridge&&start!==133)player.set(0,h(0,133),133);
   // The letter can be closed or accepted after the desert has been
   // built. Choose a seat only once the player commits to the flight.
   if(api.camp.launch||saved?.crossed==='house'){
     const x=hx+7.5,z=hz-2.6;
     player.set(x,h(x,z),z);heading=walkYaw=.19;
     if(api.camp.launch)ride=true;
     hints();rideCamera(0,0,{x:0,z:0,lookX:0,lookY:0})
   }
   delete api.camp.ridge;
   api.root.append(transit.skip,alert,film);
   const footer=api.root.querySelector('#footer');
   footer.insertBefore(orbital.button,footer.querySelector('#switch'))
 }
 return {mount,resize,arrive,atmosphere,setGold:on=>skiff.setGold?.(on),preparePeople,departure:transit.departure,park:orbital.park,prepareLanding:orbital.prepareLanding,departAlba:orbital.departAlba,departEarth(){launch(0);orbital.departEarth()},portrait:pilot.root,pass:area.pass,get vehicle(){return skiff.root},update,action,chart,listener,recover,items,equip,get locked(){return transit.active},dispose(){api.root.classList.remove('at-table');stopLinking();tape.dispose();groundShadow.dispose();transit.dispose();villages.dispose?.();orbital.dispose();alert.remove();film.remove();if(caught)api.root.classList.remove('caught')},get caught(){return !!caught||orbital.lost},get ambience(){return orbital.active?orbital.distress:transit.active?null:listen()},get soundArea(){return orbital.lost?'silence':orbital.walking||(orbital.onIce?'ice':orbital.active||transit.active?'orbit':'dunes')},get motorSpeed(){return orbital.active?orbital.motorSpeed:ride&&!caught&&!api.cover&&!transit.active?pace:null},get airborne(){return orbital.active},get speed(){return orbital.active?min(30,orbital.speed*.08):pace},snapshot:()=>({x:player.x,z:player.z,heading,ride,crossed})}
}

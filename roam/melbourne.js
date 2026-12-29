import {flock} from './flock.js';
import {mountKeepsake} from './keepsakeProp.js';
import {streetKit} from './streetKit.js';
import {warnings} from './rightOfWay.js';
import {melbourneStops} from './melbourneStops.js';
import {boundary} from './rolled.js';
import {celestial,entrance,tableLine} from './celestial.js';
import {littleBourkeStreet} from './littleBourke.js';
import {redGate} from './redGate.js';
import {gate,littleBourke,alleyFloor} from './tramStreets.js';
import {arcades} from './arcades.js';
import {hallFlags} from './hallFlags.js';
import {townHall} from './townHall.js';
import {cityTram} from './cityTram.js';
import {south,blocksFoot,port,elevation,tread,here,clocks} from './riverWalk.js';
import {printCamera} from './prints.js';
import {commuters} from './commuters.js';
import {ferries} from './riverTraffic.js';
import {riverSound} from './yarraSound.js';
import {tramRide} from './tramRide.js';
import {trams} from './tram.js';
import {tramGlass} from './tramCabin.js';
import {avenue} from './flindersTraffic.js';
import {roads,stop} from './swanston.js';
import {cathedral} from './stPauls.js';
import {fedSquare} from './square.js';
import {hamerHall,terrace} from './hamer.js';
import {planeTrees,riverside} from './planes.js';
import {station} from './flinders.js';
import {skyline} from './skyline.js';
import {evening,stone} from './yarraLight.js';
import {river} from './yarra.js';
import {sceneLight} from './cityLight.js';
import {cityHero} from './cityHero.js';
import {cityFoot} from './cityFoot.js';
import {lanes} from './lanes.js';
import {lens} from './graphics.js';
import {contactShadows} from './contactGround.js';
import {banks,bridge,lamps} from './princes.js';
const {min,max,PI,cos,sin,exp,hypot}=Math;
const prints=[
 {id:'yarra',name:'Princes Bridge',label:'the Yarra',yaw:1.844,pitch:.073,
   near:p=>p.x< -10.8&&p.x> -15.2&&p.z> -32&&p.z<17,
   caption:'Looking west from Princes Bridge, with Southbank on the left.'},
 {id:'clocks',name:'Under the clocks',label:'the station',target:clocks,pitch:.427,
   near:p=>p.x>=-22&&p.x< -10.59&&p.z> -201.14&&p.z< -190.63,
   caption:'Flinders Street Station. People have been meeting here under the clocks for generations.'},
 {id:'cathedral',name:'St Paul’s',label:'St Paul’s',yaw:-.538,pitch:.372,
   near:p=>{const [u,v]=here(p.x,p.z);return Math.abs(u)<6.4&&v>.6&&v<7.6;},
   caption:'Across the tracks from the station steps.'},
 {id:'avenue',name:'Celestial Avenue',label:'Celestial Avenue',yaw:0,pitch:.083,
   near:p=>p.x>115.14&&p.x<120.15&&Math.abs(p.z-littleBourke)<5.32,
   caption:'The queue winds down the little side lane opposite Supper Inn.'},
 {id:'gate',name:'Chinatown',label:'Chinatown',target:{x:gate,z:littleBourke},pitch:.195,
   near:p=>p.x> -7.09&&p.x< -.44&&Math.abs(p.z-littleBourke)<4.623,
   caption:'Little Bourke Street, looking east from Swanston Street.'},
 {id:'town',name:'Town Hall',label:'Town Hall',target:{x:19.713,z:-480.616},pitch:.349,
   near:p=>p.x< -6.135&&p.x> -11.46&&p.z> -471&&p.z< -433,
   caption:'The portico and clock tower at Swanston and Collins streets.'},
 {id:'square',name:'Fed Square',label:'Fed Square',yaw:-1.668,pitch:.157,
   near:p=>p.x>=14.669&&p.x<29&&p.z< -149&&p.z> -181,
   caption:'The shards of sandstone, zinc and glass at Federation Square.'}
];
export function* melbourne(T,scene,camera,api,saved){
 camera.far=2900;camera.near=.063;camera.updateProjectionMatrix();
 const dusk=evening(T,scene),mat=stone(T,dusk.shared,scene.userData.lowPower||scene.userData.touchAuto);yield;
 const water=river(T,scene,dusk.shared);yield;
 yield* skyline(T,scene,dusk.shared);
 banks(T,scene,mat);yield;
 bridge(T,scene,mat);yield;
 yield* roads(T,scene,mat);
 const panes=tramGlass(T,dusk.shared);
 yield* cityTram(T,scene,mat,panes);
 yield* arcades(T,scene,mat);
 const beforeGate=scene.children.length;
 const gateLanterns=redGate(T,scene,mat);
 const gateLanternMesh=scene.children.slice(beforeGate).find(o=>o.isInstancedMesh)||scene.children.at(-1);
 if(gateLanternMesh)gateLanternMesh.userData.warmAlways=true;
 yield;
 yield* littleBourkeStreet(T,scene,mat);
 const line=tableLine(),entranceDoor=yield* celestial(T,scene,mat);
 yield* townHall(T,scene,mat);
 hallFlags(T,scene,mat,dusk.shared);yield;
 const departures=stop(T,scene,mat,panes);yield;
 lamps(T,scene,mat);yield;
 const stationClock=yield* station(T,scene,mat,panes);
 yield* hamerHall(T,scene,mat,dusk.shared);
 terrace(T,scene,mat);yield;
 const stand=planeTrees(T,scene,mat,dusk.shared);
 yield* riverside(stand);
 yield* cathedral(T,scene,mat);
 const gallery=yield* fedSquare(T,scene,mat,stand,panes,api,prints);
 const tide=yield* ferries(T,scene,mat,water);
 const service=trams(T,scene,dusk.shared,panes,api.reduced);yield;
 const traffic=avenue(T,scene,mat,dusk.shared);yield;
 const tramsAt=(x,z)=>service.fleet.some(car=>Math.abs(car.z-z)<7.96&&Math.abs(x-1.654*car.s)<1.336);
 const occupied=(x,z)=>blocksFoot(x,z)||x>117.8&&z< -818&&line.guests.some(q=>!q.fallen&&!q.hide&&(q.x-x)**2+(q.z-z)**2<.073)||tramsAt(x,z);
 const walk=yield* commuters(T,scene,dusk.shared,service.fleet,line.guests,{blocked:occupied,ground:elevation});yield;
 const hero=cityHero(T,api.reduced),feet=cityFoot(tread),road=lanes(occupied,[],traffic.cars);yield;
 scene.add(hero.root);
 const gulls=flock(T,scene,api,[[-114.36,2.56,32.7,1.44,5],[-97,2.56,29.69,1.47,4]]);yield;
 const light=sceneLight(T,scene,water,'melbourne');yield;
 const groundShadow=contactShadows(T,scene,24,{tint:0x12141c,softness:3.2,lift:.028});
 const tape=mountKeepsake(T,scene,api,'melbourne',{ground:elevation,isPaused:()=>!!(journey.car||queue!==null||album.active||edge.caught)});
 const landscape=riverSound(api),album=printCamera(api,prints,gallery.replace);
 const p=new T.Vector3();
 const journey=tramRide(api,service,p);
 const edge=boundary(T,scene,camera,api,hero,walk);
 let fp=true,heading=0,pitch=0,boom=0,last='',queue=null;
 road.ground=elevation;
 road.solid=(x,z,h)=>blocksFoot(x,z)||h<3.65&&tramsAt(x,z);
 const arms=streetKit(T,scene,camera,api,'melbourne',hero,p,road,walk.people,traffic.cars,
   ()=>!edge.caught&&!journey.car&&queue===null&&!album.active);
 function place(x,z,yaw,tilt){
   arms.kit.suspend();
   edge.clear();
   p.set(x,elevation(x,z),z);
   heading=yaw;pitch=tilt;boom=0;
   queue=null;feet.reset(heading);journey.clear();album.cancel();api.clear()
 }
 function recover(){place(-123.5,south(-123.5)+14.13,-PI/2-.205,.012)}
 function visit({x,z,yaw,pitch:tilt,name}){
   place(x,z,yaw,tilt);
   api.note(name,1.75)
 }
 if(saved?.stop)visit(saved.stop);
 else if(saved?.train)place(-27.61,-188.48,-1.947,.048);
 else recover();
 function outside(){
   queue=null;
   heading=PI;pitch=-.054;
   p.set(116.922,elevation(116.922,entrance.z),entrance.z);
   feet.reset(heading)
 }
 if(saved?.supper)outside();
 // Give the return from Sin Nombre its real view before GPU preparation.
 function aim(roll=0){
   camera.rotation.set(pitch,heading,roll,'YXZ');
   const close=journey.frame(camera,fp);
   const f=lens(camera.aspect,fp||album.active?68-close*38:62,fp||album.active?82-close*32:76);
   if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}
 }
 camera.position.set(p.x,p.y+1.636,p.z);aim();camera.updateMatrixWorld();
 function atTrain(){
   if(album.active||p.x> -23||p.z> -166)return false;
   const [u,v]=here(p.x,p.z);
   return Math.abs(u)<5.85&&v>.645&&v<5.491&&cos(heading-PI*.75)>.452
 }
 function inLine(){
   return p.x>114.88&&p.x<120.42&&p.z< -820.98&&p.z>entrance.z-2.76||
     p.x>=120.42&&p.x<129.09&&p.z< -821.77&&p.z> -825.05
 }
 function join(){
   api.clear();album.cancel();api.note('');feet.reset(heading);
   if(api.reduced||!api.motion.amount){api.go('taqueria');return}
   // Cut the wait, then follow the diner in front through the door.
   // Keep the kitchen unallocated until the cut on the other side.
   api.reserve?.('taqueria');queue=-1;
   journey.flash(()=>{
     queue=0;line.admit();api.foley('latch',.617,.127);
     heading=-PI*.5;pitch=-.048;boom=0;feet.reset(heading)
   })
 }
 function enter(dt){
   const age=queue;
   queue+=dt;
   const step=max(0,min(1,(queue-.609)/1.782)),u=step*step*(3-2*step);
   const lift=max(0,min(1,(u-.782)/.16));
   pitch=-.048+.077*sin(PI*u)*api.motion.amount;
   p.x=entrance.x-2.529+2.823*u;
   p.z=entrance.z-.123-.067*sin(PI*u);
   p.y=elevation(116.922,entrance.z)+.178*lift+.023*sin(PI*7*step)*api.motion.amount;
   for(const beat of [1.122,1.454,1.823,2.149])if(age<beat&&queue>=beat)api.foley(beat>2?'wood':'bluestone',.48);
   if(age<2.275&&queue>=2.275)api.go('taqueria',outside)
 }
 function atPort(){return hypot(p.x-port.x,p.z-port.z)<2.75}
 const moods={
   default:{keyColor:0xffd3a1,keyIntensity:3.84,skyColor:0xb4d2fd,groundColor:0xc1967f,fillIntensity:1.41,skyTint:[1,1,1],mistTint:[1,1,1],night:0},
   golden:{keyColor:0xff9d4d,keyIntensity:4.20,skyColor:0x8ea9e6,groundColor:0xd68558,fillIntensity:1.28,skyTint:[1.14,.90,.74],mistTint:[1.18,.88,.70],night:.15},
   blue:{keyColor:0x6f94d6,keyIntensity:1.25,skyColor:0x4b6db0,groundColor:0x5c475c,fillIntensity:1.02,skyTint:[.34,.45,.78],mistTint:[.42,.52,.82],night:.72},
   night:{keyColor:0x7b9fd8,keyIntensity:.72,skyColor:0x293f6e,groundColor:0x3b2d42,fillIntensity:.78,skyTint:[.12,.17,.34],mistTint:[.20,.27,.46],night:1}
 };
 function atmosphere(preset){
   const key=typeof preset==='string'?preset:(preset?.mode||preset?.id||'default');
   const base=moods[key]||moods.default;
   const m=preset&&typeof preset==='object'?{...base,...preset}:base;
   dusk.key.color.setHex(m.keyColor);
   dusk.key.intensity=m.keyIntensity;
   dusk.fill.color.setHex(m.skyColor);
   dusk.fill.groundColor.setHex(m.groundColor);
   dusk.fill.intensity=m.fillIntensity;
   dusk.shared.uSkyTint.value.set(...m.skyTint);
   dusk.shared.uMistTint.value.set(...m.mistTint);
   dusk.shared.uNight.value=m.night
 }
 const warmTargets=[service.fleet[0]?.frame,gateLanternMesh].filter(Boolean);
 let warmLink=null,warmDone=false;
 function stopWarming(){
   try{warmLink?.return?.()}catch{}
   warmLink=null;warmDone=true
 }
 function preparePeople(renderer,lighting){
   if(warmDone||!lighting?.firstFigure)return;
   try{
     if(warmLink){
       if(warmLink.next().done)warmLink=null;
       return
     }
     const nextTarget=warmTargets.shift();
     if(!nextTarget){warmDone=true;return}
     warmLink=lighting.firstFigure(renderer,camera,nextTarget,true)
   }catch{stopWarming()}
 }
 const warn=warnings(api);
 function update(dt,time,input){
   mat.water.tick(dt,!api.reduced&&!scene.userData.lowPower);
   if(edge.caught){
     tide.step(time,dt);gateLanterns(time,p,api.reduced);stationClock(time,p,api.reduced);
     service.step(dt,p);traffic.step(dt,time,p,service.fleet);
     groundShadow.begin();service.shadows(groundShadow,p);traffic.shadows(groundShadow,p);groundShadow.end();
     walk(dt,time,p,null,camera);dusk.track(p,time,true);
     const stop=edge.frame(dt,time);
     if(!stop)return;
     visit(stop);dt=0
   }
   if(!journey.car&&queue===null){
     heading-=input.lookX*.0049;
     pitch=max(-1.134,min(1.15,pitch-input.lookY*.0036))
   }
   tide.step(time,dt);
   gateLanterns(time,p,api.reduced);
   stationClock(time,p,api.reduced);
   const walking=journey.car||queue!==null||p.y<9?null:feet;
   service.step(dt,p,journey.car,walking);
   departures(service.fleet);
   traffic.step(dt,time,p,service.fleet,walking);
   groundShadow.begin();service.shadows(groundShadow,p);traffic.shadows(groundShadow,p);groundShadow.end();
   warn(traffic.cars,p,heading,time);
   const ride=journey.update(dt,time,input);
   if(ride){
     heading=ride.yaw;pitch=ride.pitch;
     if(ride.done)feet.reset(heading)
   }
   if(queue!==null){if(queue>=0)enter(dt)}
   else if(!journey.car){
     feet.traction=alleyFloor(p.x,p.z)?.83:1;
     feet.step(dt,input,heading,p,road)
   }
   const high=elevation(p.x,p.z),motion=api.reduced?0:api.motion.amount;
   if(!journey.car&&queue===null)p.y=high;
   entranceDoor(line.update(dt,queue!==null&&queue>=0));
   walk(dt,time,p,journey.car||queue!==null?null:feet,camera);
   if(!journey.car&&queue===null&&edge.check(dt,p)){
     arms.kit.suspend();album.cancel();api.prompt('');last='';edge.frame(0,time);return
   }
   const framing=album.update(dt,p,input);
   if(framing)[heading,pitch]=framing;
   hero.root.position.copy(p);hero.root.position.y+=feet.alt;
   hero.root.rotation.y=feet.yaw;
   feet.surface=journey.car||queue!==null?null:tread;
   hero.update(dt,time,feet.speed,feet.alt,feet.lift,0,journey.gesture,feet.load,feet);
   if(hero.root.userData.footfall){
     const force=feet.land?.99:.34+feet.speed*.043;
     const lane=alleyFloor(feet.stepX,feet.stepZ);
     api.foley(lane?'wetStone':'bluestone',force);
     if(lane){
       mat.water.tap(feet.stepX,feet.stepZ,1.43*force);
       const pan=p.x>119.87?sin(heading):cos(heading);
       api.foley('laneReturn',force,pan)
     }
   }
   let reach=0;
   const sx=sin(heading)*cos(pitch),sz=cos(heading)*cos(pitch);
   if(!fp&&!album.active&&!journey.car&&queue===null)for(let k=.33;k<4.38;k+=.18){
     if(occupied(p.x+k*sx,p.z+k*sz)||high+1.35-sin(pitch)*k<elevation(p.x+k*sx,p.z+k*sz)+.27)break;
     reach=k
   }
   boom=reach<boom?reach:boom+(reach-boom)*(1-exp(-dt*10));
   hero.root.visible=boom>.78&&!journey.car;
   if(hero.root.visible&&feet.alt<.42)walk.shade(p.x,high,p.z,.89,1.23,feet.yaw);
   const level=feet.eye(dt,p.y,motion,boom>.78);
   camera.position.set(p.x+boom*sx+cos(heading)*feet.shoulder,level+1.636+feet.alt*(.63+.37*motion)-feet.drop*motion+boom*(.126-sin(pitch)),p.z+boom*sz-sin(heading)*feet.shoulder);
   if(ride&&!ride.done)camera.position.set(p.x,ride.y,p.z);
   if(arms.armed&&hero.root.visible){
     const side=min(.635,boom*.217,camera.aspect*.865);
     const x=p.x+boom*sx+cos(heading)*side,z=p.z+boom*sz-sin(heading)*side;
     if(!occupied(x,z)){camera.position.x=x;camera.position.z=z}
   }
   aim(ride?.roll);arms.update(dt,input,feet);
   gulls(dt,p,heading,feet.speed,arms.kit.uses,walk.people);
   dusk.track(p,time,true);
   landscape.listen(p,heading,traffic.cars,service.fleet,tide.pos,time,journey.car);
   const frame=gallery.nearby(p,heading);
   gallery.tick(dt,p,heading);
   tape.update(dt,time,p.x,p.y,p.z,heading);
   const prompt=queue!==null?'':journey.car?journey.prompt():atPort()?'Walk to South Beach':inLine()?'Join the queue':atTrain()?'Night train to Times Square':
     frame&&!album.active?(frame.own?'View your photo · '+frame.view.name:'Travel to '+(frame.view.id==='clocks'?'the station clocks':frame.view.name)):journey.prompt(heading)||album.prompt||tape.prompt;
   if(prompt!==last){last=prompt;api.prompt(prompt)}
 }
 function action(name){
   if(queue!==null||edge.caught||arms.action(name))return;
   if(journey.car){
     if(name==='use')journey.use();
     if(name==='jump')journey.express();
     return
   }
   if(name==='use'&&!album.active){
     const frame=gallery.nearby(p,heading);
     if(frame){gallery.use(frame,album,visit);return}
   }
   if(name==='use'&&atTrain()){api.clear();api.go('nyc');return}
   if(name==='use'&&journey.prompt(heading)){feet.reset(heading);album.cancel();journey.use(heading);return}
   if(name==='view'){album.cancel();fp=!fp}
   if(name==='jump')feet.jump();
   if(name==='use'&&inLine())join();
   else if(name==='use'&&atPort())api.exit();
   else if(name==='use'&&!album.active&&tape.use())return;
   else if(name==='use'||name==='primary'&&album.active)album.use(heading,pitch,p)
 }
 function chart(){return {x:p.x,z:p.z,yaw:heading,hide:!!journey.car,points:melbourneStops}}
 function guide(){
   if(journey.car)return journey.prompt()?'Ring the bell for Town Hall, or stay on for the last stop.':'Get off at the next stop or skip ahead.';
   if(p.x>112&&p.z< -796)return 'Taqueria Sin Nombre is at number 12-14. Look for the queue by the side lane.';
   if(p.z< -704)return 'Walk through the red gate. Follow the lanterns for 100 metres and turn left at Celestial Avenue.';
   if(p.x>14&&p.z< -151&&p.z> -196)return 'The windows at Fed Square show your photos in colour. Pick a black and white print to go there.';
   if(p.z< -156)return 'The northbound tram stops on the west side of the tracks. It stops at Town Hall and Chinatown.';
   return 'Cross Princes Bridge. Board the tram to Chinatown by Flinders Street Station.'
 }
 function items(){return [
   ...album.items(),
   {name:'River walk',id:'steps',icon:'city',action:'Mark the steps',description:'Walk up the steps beside Hamer Hall. At the top, follow the river to Princes Bridge.'},
   {name:'The clocks',id:'station',icon:'ticket',action:'Mark the station',description:'Cross Princes Bridge. Face the clocks on the station steps to take the night train to Times Square.'},
   {name:'Swanston Street',id:'tram',icon:'ticket',action:'Mark the tram stop',description:'From the station, cross to the platform in the middle of the road. Ride to Chinatown or ring the bell for Town Hall.'}
 ]}
 return {update,action,chart,guide,recover,visit,atmosphere,preparePeople,portrait:hero.root,lighting:light,cancelPhoto:album.cancel,get caught(){return edge.caught},
   get wheel(){return edge.caught||queue!==null||journey.car||album.active?null:arms.kit},get weapons(){return arms.available},
   render(renderer,...args){arms.kit.align(camera);light.draw(renderer,...args);album.expose(renderer.domElement)},
   dispose(){stopWarming();tape.dispose();groundShadow.dispose();edge.dispose();journey.dispose();album.dispose();gallery.dispose();landscape.dispose()},
   items,equip(id){
     if(id==='steps'||id==='station')api.route(id==='steps'?'River Terrace':'Flinders Street Station');
     else if(id==='tram')api.route('Tram stop');
     else album.show(id)
   }}
}

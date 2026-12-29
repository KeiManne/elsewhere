import {streetLamp} from './broadwayCanopies.js';
import {mountKeepsake} from './keepsakeProp.js';
import {flock} from './flock.js';
import {streetKit} from './streetKit.js';
import {warnings} from './rightOfWay.js';
import {broadwayFilm} from './broadwayFilm.js';
import {broadwaySteam} from './broadwaySteam.js';
import {lunchRun} from './lunch.js';
import {pushcarts,keepers} from './pushcart.js';
import {seventhSound} from './seventhSound.js';
import {train} from './express.js';
import {yourLights} from './yourLights.js';
import {fortySecond} from './fortySecond.js';
import {broadwayPlaza} from './broadwayPlaza.js';
import {midnightCrowd} from './midnightCrowd.js';
import {fixtures,lettering} from './marquee.js';
import {walkSignals} from './walkSignal.js';
import {yellowCabs} from './yellowCab.js';
import {timesStreet,stops,subway,nearestAwning,roofHit} from './timesStreet.js';
import {night} from './timesLight.js';
import {theatreDistrict} from './theatreDistrict.js';
import {granite} from './granite.js';
import {streetWater} from './streetWater.js';
import {streetSight} from './streetSight.js';
import {rainfall} from './rainfall.js';
import {marqueeShade} from './marqueeShade.js';
import {bills} from './handbills.js';
import {stairs} from './duffy.js';
import {theatre} from './theatre.js';
import {lastTwo} from './lastTwo.js';
import {bowtie} from './bowtie.js';
import {sceneLight} from './cityLight.js';
import {cityHero} from './cityHero.js';
import {cityFoot} from './cityFoot.js';
import {printCamera} from './prints.js';
import {lanes} from './lanes.js';
import {lens} from './graphics.js';

const {sin,cos,PI,exp,min,max}=Math;
const stairsPhoto={id:'duffy',name:'Times Square',label:'Seventh Avenue',yaw:PI+.098,pitch:.116,
 near:p=>p.z< -138&&p.z> -144&&p.x> -28.7&&p.x< -14&&p.y>3.03,
 caption:'Looking south from the red steps in Duffy Square.'};

export function* nyc(T,scene,camera,api,saved){
 camera.near=.064;camera.far=1650;camera.updateProjectionMatrix();
 scene.background=new T.Color(0x060914);
 const street=timesStreet(),light=night(T,scene,street,api);
 const signs=lettering(T,scene,light);
 const shops=yield* theatreDistrict(T,scene,street,light,signs);
 const film=broadwayFilm(T,light.shared,api);
 bowtie(T,scene,light,film);yield;
 const rig=fixtures(T,scene,light);
 const water=streetWater();
 stairs(T,scene,rig,light,water);yield;
 const office=yield* theatre(T,scene,light,shops,street,api);
 const rain=rainfall(T,scene,light,office,water,api,street);
 const traffic=yellowCabs(T,scene,light),warn=warnings(api);yield;
 const crossings=walkSignals(T,scene,street,light,rig,signs,traffic.lights);
 fortySecond(street,light,rig,signs);
 pushcarts(street,rig,signs,light);
 const steam=broadwaySteam(T,scene,rig,street,light);yield;
 const furniture=yield* broadwayPlaza(T,scene,rig,street,light,signs);yield;
 rig.finish(false);signs.finish();yield;
 const crowd=yield* midnightCrowd(T,scene,light,street,traffic,office,shops.roofs);
 const tickets=lastTwo(T,scene,api,office,crowd.cast);yield;
 const kitchen=yield* keepers(T,scene,crowd.cast,api);
 const lunch=lunchRun(T,scene,api,kitchen.cooks);
 const points=[...stops,...lunch.points,tickets.point,shops.records.point];
 const carriage=train(T,scene),sounds=seventhSound(api,office.root.position);
 const hero=cityHero(T,api.reduced),feet=cityFoot(street.sole),road=lanes(street.blocked,[],traffic.fleet);yield;
 const shadows=marqueeShade(T,scene,office,hero,crowd.people);
 const flyers=bills(T,scene,light,office,water,api,hero);
 const fill=new T.HemisphereLight(0xe6e3fc,0x765366,1.21);
 const key=new T.DirectionalLight(0xffcc94,1.55);key.position.set(-7,11,9);
 scene.add(fill,key,hero.root);
 const album=printCamera(api,[stairsPhoto]),display=yourLights(api,light,stairsPhoto);
 function cancel(){return tickets.cancel()||album.cancel()||display.cancel()}
 const actors=[...traffic.actors,...crowd.actors];
 const sight=streetSight(T,[...actors,...furniture],office.root.position);
 const passing=shops.cast(hero.root,actors,sight);
 const floor=granite(T,scene,street,light,passing,water,sight);yield;
 const pigeons=flock(T,scene,api,[[-20.8,0,-121.45,.11,6],[25,0,195.8,.65,5],[16.54,0,127.78,-.19,4]],true);
 const grade=sceneLight(T,scene,floor,'nyc');yield;
 const tape=mountKeepsake(T,scene,api,'nyc',{ground:street.ground,isPaused:()=>!!(tickets.active||album.active||display.running||lunch.close)});
 const p=new T.Vector3();
 let heading,pitch,fp=true,boom=0,last='',ambientTick=0,ambientDt=0,kitchenDt=0;
 road.ground=street.ground;road.solid=street.blocked;
 const arms=streetKit(T,scene,camera,api,'nyc',hero,p,road,[...crowd.people,...kitchen.cooks],traffic.fleet,
   ()=>!album.active&&!display.running&&!lunch.close&&!api.speaking&&!tickets.active);
 function recover(){
   arms.kit.suspend();
   shops.records.clear();
   lunch.cancel();api.stopVoice();heading=.186;pitch=.157;boom=0;
   p.set(36.2,0,209.78);feet.reset(heading);api.clear();cancel()
 }
 recover();
 if(saved?.train){
   heading=.02;pitch=.314;
   p.set(subway.x,-subway.depth,subway.z+subway.run+.116);feet.reset(heading)
 }
 function atTrain(){return Math.abs(p.x-subway.x)<subway.width/2&&p.z>subway.z+2.67&&p.z<subway.z+subway.length&&cos(heading)<.09}
 function update(dt,time,input,lastStep=true){
   heading-=.0049*input.lookX;pitch=min(1.37,max(-1.23,pitch-.0036*input.lookY));
   const compact=!!(scene.userData.touchAuto||scene.userData.lowPower);
   const runAmbient=!compact||((ambientTick++&1)===0);
   ambientDt+=dt;
   const adt=compact?ambientDt:dt;
   if(runAmbient)ambientDt=0;
   const wet=!api.reduced&&!scene.userData.lowPower&&p.y>-.39;
   if(runAmbient)floor.water.tick(adt,wet);
   const roof=nearestAwning(shops.roofs,p.x,p.z);
   streetLamp(light.shared,roof,p);
   rain(dt,p,heading,roof);
   crowd.update(dt,time,p,feet,wet?floor.water:null,lastStep,heading);
   kitchenDt+=dt;
   if(!compact||lunch.close||runAmbient){
     kitchen.step(kitchenDt,time,p,lunch.facing);kitchenDt=0
   }
   lunch.pose(dt);
   traffic.step(dt,time,p,crowd.crossers,p.y>-.5?feet:null);
   if(runAmbient)crossings();
   if(runAmbient)steam(adt,traffic.fleet,p,api.reduced);
   if(wet&&runAmbient)for(const taxi of traffic.fleet){
     if(taxi.speed<1.5||(taxi.x-p.x)**2+(taxi.z-p.z)**2>9*9)continue;
     const axle=Math.floor(taxi.travel*.638);
     if(axle===taxi.lastSplash)continue;
     taxi.lastSplash=axle;
     const side=axle%2?.82:-.82;
     floor.water.tap(taxi.x-taxi.dx*1.34+taxi.dz*side,taxi.z-taxi.dz*1.34-taxi.dx*side,min(1,taxi.speed*.133),true)
   }
   warn(traffic.fleet,p,heading,time);
   feet.traction=p.y<-.1&&p.y>-.14?.81:1;
   feet.step(dt,input,heading,p,road);
   p.y=street.ground(p.x,p.z);
   const framed=display.update(dt,p,input)||album.update(dt,p,input);
   if(framed)[heading,pitch]=framed;
   hero.root.position.copy(p);hero.root.position.y+=feet.alt;
   hero.root.rotation.y=feet.yaw;hero.update(dt,time,feet.speed,feet.alt,feet.lift,0,0,feet.load,feet);
   const force=hero.root.userData.footfall?(feet.land?.99:.364+feet.speed*.04):0;
   if(force){
     const paving=p.y>=-.14;
     if(paving){
       floor.water.tap(feet.stepX,feet.stepZ,force*1.37);
       rain.splash(feet.stepX,p.y,feet.stepZ,force)
     }
     api.foley(paving?'wetStone':'bluestone',force)
   }
   shops.records.step(dt,p,heading,feet.speed,force,api,arms.armed||display.running||album.active);
   const motion=api.reduced?0:api.motion.amount;
   const sx=sin(heading)*cos(pitch),sz=cos(heading)*cos(pitch);
   let reach=0;
   if(!fp&&!tickets.inHand&&!album.active&&!display.watching)for(let k=.32;k<4.3;k+=.174){
     const a=p.x+k*sx,b=p.z+k*sz;
     if(street.blocked(a,b)||street.ground(a,b)>p.y+1.34+feet.alt-k*sin(pitch)||
       roofHit(roof,a,p.y+1.638+feet.alt+k*(.145-sin(pitch)),b))break;
     reach=k
   }
   boom=reach<boom?reach:boom+(reach-boom)*(1-exp(-12.85*dt));
   hero.root.visible=boom>.78;
   const level=feet.eye(dt,p.y,motion,boom>.78);
   camera.position.set(p.x+boom*sx+cos(heading)*feet.shoulder,level+1.638+feet.alt*(.63+.37*motion)-feet.drop*motion+boom*(.145-sin(pitch)),p.z+boom*sz-sin(heading)*feet.shoulder);
   if(arms.armed&&hero.root.visible){
     const side=min(.635,boom*.217,camera.aspect*.865);
     const x=camera.position.x+cos(heading)*side,z=camera.position.z-sin(heading)*side;
     if(!street.blocked(x,z)&&!roofHit(roof,x,camera.position.y,z)){camera.position.x=x;camera.position.z=z}
   }
   camera.rotation.set(pitch,heading,0,'YXZ');
   const eye=fp||album.active||display.watching;
   const f=lunch.frame(dt,input,camera,lens(camera.aspect,eye?69-12*display.zoom:61,eye?86-3*display.zoom:76));
   if(tickets.frame(dt,time,p,input,camera,f)||lunch.close)hero.root.visible=false;
   if(!compact||!fp||runAmbient)shadows(p);
   if(runAmbient)flyers(adt,time,p,feet,crowd.people,traffic.fleet);
   const uses=arms.kit.uses;
   arms.update(dt,input,feet);
   if(arms.kit.uses!==uses&&arms.kit.id!=='bat')tickets.alarm(p);
   if(runAmbient)pigeons(adt,p,heading,feet.speed,arms.kit.uses,crowd.people,wet?floor.water:null);
   sounds.listen(p,heading,traffic.fleet,crowd.close,carriage(time,p),time,light.shared.change.value,roof);
   light.tick(time);
   if(runAmbient)tape.update(adt,time,p.x,p.y,p.z,heading);
   const choice=tickets.prompt(p,heading)||lunch.prompt(p);
   const prompt=tickets.active?choice:atTrain()?'Return to Flinders Street':display.running?display.stop:display.offer(p)||album.prompt||choice||tape.prompt;
   if(prompt!==last){last=prompt;api.prompt(prompt)}
 }
 function action(name){
   if(arms.action(name))return;
   if(name==='use'&&!album.active&&!display.running&&tickets.use()){feet.reset(heading);return}
   if(name==='view'){lunch.cancel();cancel();fp=!fp}
   if(name==='jump')feet.jump();
   if(name==='use'&&atTrain())api.exit();
   else if(name==='use'&&display.running){if(display.stop)display.cancel()}
   else if(name==='use'&&display.offer(p))display.play(p,heading,pitch);
   else if(name==='use'&&!album.active&&lunch.use())feet.reset(heading);
   else if(name==='use'&&!album.active&&tape.use())return;
   else if(name==='use'||name==='primary'&&album.active)album.use(heading,pitch,p)
 }
 function chart(){return {x:p.x,z:p.z,yaw:heading,points,street,crossings:traffic.lights,hide:lunch.close||tickets.active}}
 function items(){return [...tickets.items(),...lunch.items(),...album.items(),{name:'Duffy Square',id:'red',icon:'ticket',action:'Mark the red steps',
   description:'Walk north to 47th Street. Climb the red steps for a view over the square.'}]}
 return {update,action,chart,recover,listener:name=>tickets.listener(name,p,camera)||lunch.listener(name,p,camera),portrait:hero.root,lighting:grade,cancelPhoto:cancel,
   get wheel(){return arms.available},get weapons(){return arms.available},
   pauseFilm:film.pause,
   render(renderer,...args){
     arms.kit.align(camera);film.show(camera);
     sight.start(camera,crowd.poseVisible);
     try{grade.draw(renderer,...args)}finally{sight.restore()}
     display.fresh(album.expose(renderer.domElement))
   },
   dispose(){tape.dispose();tickets.cancel();film.dispose();sounds.dispose();display.cancel();album.dispose()},items,
   equip(id){if(id==='G12')tickets.read();else if(id==='lunch')lunch.mark();else if(id==='red')api.route('Red steps');else album.show(id)}}
}

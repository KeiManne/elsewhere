import {midnightCrowd} from './midnightCrowd.js';
import {fixtures,lettering} from './marquee.js';
import {walkSignals} from './walkSignal.js';
import {yellowCabs} from './yellowCab.js';
import {timesStreet,stops} from './timesStreet.js';
import {night} from './timesLight.js';
import {theatreDistrict} from './theatreDistrict.js';
import {granite} from './granite.js';
import {stairs} from './duffy.js';
import {bowtie} from './bowtie.js';
import {sceneLight} from './cityLight.js';
import {cityHero} from './cityHero.js';
import {cityFoot} from './cityFoot.js';
import {printCamera} from './prints.js';
import {lanes} from './lanes.js';
import {lens} from './graphics.js';

const {sin,cos,PI,exp,min,max,hypot}=Math;
const stairsPhoto={id:'duffy',name:'Times Square',label:'Seventh Avenue',yaw:PI+.098,pitch:.116,
 near:p=>p.z< -138&&p.z> -144&&p.x> -28.7&&p.x< -14&&p.y>3.03,
 caption:'Looking south from the red steps in Duffy Square.'};

export function* nyc(T,scene,camera,api){
 camera.near=.064;camera.far=1650;camera.updateProjectionMatrix();
 scene.background=new T.Color(0x060914);
 const street=timesStreet(),light=night(T,scene,street,api);
 yield* theatreDistrict(T,scene,street,light);
 bowtie(T,scene,light);yield;
 const rig=fixtures(T,scene,light),signs=lettering(T,scene,light);
 stairs(T,scene,rig,signs,light);yield;
 const traffic=yellowCabs(T,scene,light);yield;
 const crossings=walkSignals(T,scene,street,light,rig,signs,traffic.lights);
 rig.finish(false);signs.finish();yield;
 const crowd=yield* midnightCrowd(T,scene,light,street,traffic);
 const floor=granite(T,scene,street,light);
 const hero=cityHero(T,api.reduced),feet=cityFoot(),road=lanes(street.blocked,[],traffic.fleet);
 const fill=new T.HemisphereLight(0xe6e3fc,0x765366,1.21);
 const key=new T.DirectionalLight(0xffcc94,1.55);key.position.set(-7,11,9);
 scene.add(fill,key,hero.root);
 const album=printCamera(api,[stairsPhoto]);
 const grade=sceneLight(T,scene,floor,'nyc');
 const p=new T.Vector3();
 let heading,pitch,fp=true,boom=0,last='';
 function recover(){
   heading=.186;pitch=.157;boom=0;
   p.set(34,0,209.78);feet.reset(heading);api.clear();album.cancel()
 }
 recover();
 function atTrain(){return hypot(p.x-35.5,p.z-220)<4}
 function update(dt,time,input){
   heading-=.0049*input.lookX;pitch=min(1.37,max(-1.23,pitch-.0036*input.lookY));
   crowd.update(dt,time,p);
   traffic.step(dt,time,p,crowd.crossers);crossings();
   feet.step(dt,input,heading,p,road);
   p.y=street.ground(p.x,p.z);
   const framed=album.update(dt,p,input);
   if(framed)[heading,pitch]=framed;
   hero.root.position.copy(p);hero.root.position.y+=feet.alt;
   hero.root.rotation.y=feet.yaw;hero.update(dt,time,feet.speed,feet.alt,feet.lift,0,0,feet.load,feet);
   if(hero.root.userData.footfall)api.foley('bluestone',feet.land?.99:.364+feet.speed*.04);
   const motion=api.reduced?0:api.motion.amount;
   const sx=sin(heading)*cos(pitch),sz=cos(heading)*cos(pitch);
   let reach=0;
   if(!fp&&!album.active)for(let k=.32;k<4.3;k+=.174){
     const a=p.x+k*sx,b=p.z+k*sz;
     if(street.blocked(a,b)||street.ground(a,b)>p.y+1.34+feet.alt-k*sin(pitch))break;
     reach=k
   }
   boom=reach<boom?reach:boom+(reach-boom)*(1-exp(-12.85*dt));
   hero.root.visible=boom>.78;
   const foot=motion*min(1,feet.speed/4.2)*sin(time*11)*.017;
   camera.position.set(p.x+boom*sx,p.y+1.638+feet.alt*(.63+.37*motion)-feet.drop*motion+foot+boom*(.145-sin(pitch)),p.z+boom*sz);
   camera.rotation.set(pitch,heading,0,'YXZ');
   const f=lens(camera.aspect,fp||album.active?69:61,fp||album.active?86:76);
   if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}
   light.tick(time);
   const prompt=atTrain()?'Return to Flinders Street':album.prompt;
   if(prompt!==last){last=prompt;api.prompt(prompt)}
 }
 function action(name){
   if(name==='view'){album.cancel();fp=!fp}
   if(name==='jump')feet.jump();
   if(name==='use'&&atTrain())api.exit();
   else if(name==='use'||name==='primary'&&album.active)album.use(heading,pitch,p)
 }
 function chart(){return {x:p.x,z:p.z,yaw:heading,points:stops,street}}
 function items(){return [...album.items(),{name:'Duffy Square',id:'red',icon:'ticket',action:'Mark the red steps',
   description:'Walk north to 47th Street. Climb the red steps for a view over the square.'}]}
 return {update,action,chart,recover,portrait:hero.root,lighting:grade,cancelPhoto:album.cancel,
   render(renderer,...args){grade.draw(renderer,...args);album.expose(renderer.domElement)},
   dispose(){album.dispose()},items,
   equip(id){if(id==='red')api.route('Red steps');else album.show(id)}}
}

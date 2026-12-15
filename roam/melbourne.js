import {south,blocksFoot,port,elevation,here,clocks} from './riverWalk.js';
import {printCamera} from './prints.js';
import {commuters} from './commuters.js';
import {ferries} from './riverTraffic.js';
import {riverSound} from './yarraSound.js';
import {trams} from './tram.js';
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
 {id:'square',name:'Fed Square',label:'Fed Square',yaw:-1.668,pitch:.157,
   near:p=>p.x>=14.669&&p.x<29&&p.z< -149&&p.z> -181,
   caption:'The shards of sandstone, zinc and glass at Federation Square.'}
];
const knots=[
 port,{x:-89,z:41.36,name:'River Terrace',icon:'city'},
 {x:-12.9,z:-8,name:'Princes Bridge',icon:'city'},
 {x:-23,z:-193,name:'Flinders Street Station',icon:'ticket'}
];
export function* melbourne(T,scene,camera,api){
 camera.far=2900;camera.near=.063;camera.updateProjectionMatrix();
 const dusk=evening(T,scene),mat=stone(T,dusk.shared);
 const water=river(T,scene,dusk.shared);
 yield* skyline(T,scene,dusk.shared);
 banks(T,scene,mat);yield;
 bridge(T,scene,mat);yield;
 yield* roads(T,scene,mat);
 stop(T,scene,mat);yield;
 lamps(T,scene,mat);yield;
 yield* station(T,scene,mat);
 yield* hamerHall(T,scene,mat);
 terrace(T,scene,mat);yield;
 const stand=planeTrees(T,scene,mat,dusk.shared);
 yield* riverside(stand);
 yield* cathedral(T,scene,mat);
 yield* fedSquare(T,scene,mat,stand);
 const tide=yield* ferries(T,scene,mat,water);
 const service=trams(T,scene,mat);yield;
 const traffic=avenue(T,scene,mat,dusk.shared);yield;
 const walk=yield* commuters(T,scene,dusk.shared);yield;
 const occupied=(x,z)=>blocksFoot(x,z)||service.fleet.some(car=>Math.abs(car.z-z)<7.96&&Math.abs(x-1.654*car.s)<1.336);
 const hero=cityHero(T,api.reduced),feet=cityFoot(),road=lanes(occupied,[],traffic.cars);
 scene.add(hero.root);
 const light=sceneLight(T,scene,water,'melbourne');
 const landscape=riverSound(api),album=printCamera(api,prints);
 const p=new T.Vector3();
 let fp=true,heading=0,pitch=0,boom=0,last='';
 function recover(){
   p.set(-123.5,0,south(-123.5)+14.13);
   p.y=elevation(p.x,p.z);
   heading=-PI/2-.205;pitch=.012;boom=0;
   feet.reset(heading);album.cancel();api.clear()
 }
 recover();
 function atPort(){return hypot(p.x-port.x,p.z-port.z)<2.75}
 function update(dt,time,input){
   heading-=input.lookX*.0049;
   pitch=max(-1.134,min(1.15,pitch-input.lookY*.0036));
   tide.step(time,dt);
   service.step(dt,p);
   traffic.step(dt,time,p,service.fleet);
   feet.step(dt,input,heading,p,road);
   const high=elevation(p.x,p.z),motion=api.reduced?0:api.motion.amount;
   p.y=high;
   walk(dt,time,p);
   const framing=album.update(dt,p,input);
   if(framing)[heading,pitch]=framing;
   hero.root.position.copy(p);hero.root.position.y+=feet.alt;
   hero.root.rotation.y=feet.yaw;
   hero.update(dt,time,feet.speed,feet.alt,feet.lift,0,0,feet.load,feet);
   if(hero.root.userData.footfall)api.foley('bluestone',feet.land?.99:.34+feet.speed*.043);
   let reach=0;
   const sx=sin(heading)*cos(pitch),sz=cos(heading)*cos(pitch);
   if(!fp&&!album.active)for(let k=.33;k<4.38;k+=.18){
     if(occupied(p.x+k*sx,p.z+k*sz)||high+1.35-sin(pitch)*k<elevation(p.x+k*sx,p.z+k*sz)+.27)break;
     reach=k
   }
   boom=reach<boom?reach:boom+(reach-boom)*(1-exp(-dt*10));
   hero.root.visible=boom>.78;
   const foot=motion*min(1,feet.speed/4.2)*sin(time*11)*.017;
   camera.position.set(p.x+boom*sx,p.y+1.636+feet.alt*(.63+.37*motion)-feet.drop*motion+foot+boom*(.126-sin(pitch)),p.z+boom*sz);
   camera.rotation.set(pitch,heading,0,'YXZ');
   const f=lens(camera.aspect,fp||album.active?68:62,fp||album.active?82:76);
   if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}
   dusk.track(p,time,true);
   landscape.listen(p,heading,traffic.cars,service.fleet,tide.pos,time);
   const prompt=atPort()?'Walk to South Beach':album.prompt;
   if(prompt!==last){last=prompt;api.prompt(prompt)}
 }
 function action(name){
   if(name==='view'){album.cancel();fp=!fp}
   if(name==='jump')feet.jump();
   if(name==='use'&&atPort())api.exit();
   else if(name==='use'||name==='primary'&&album.active)album.use(heading,pitch,p)
 }
 function chart(){return {x:p.x,z:p.z,yaw:heading,points:knots}}
 function items(){return [
   ...album.items(),
   {name:'River walk',id:'steps',icon:'city',action:'Mark the steps',description:'Walk up the steps beside Hamer Hall. At the top, follow the river to Princes Bridge.'},
   {name:'The clocks',id:'station',icon:'ticket',action:'Mark the station',description:'Cross Princes Bridge. The clocks are above the station steps, under the green dome.'}
 ]}
 return {update,action,chart,recover,portrait:hero.root,lighting:light,cancelPhoto:album.cancel,
   render(renderer,...args){light.draw(renderer,...args);album.expose(renderer.domElement)},
   dispose(){album.dispose();landscape.dispose()},
   items,equip(id){
     if(id==='steps'||id==='station')api.route(id==='steps'?'River Terrace':'Flinders Street Station');
     else album.show(id)
   }}
}

import {origin} from './martFront.js';
import {shopDoor} from './footpath.js';
import {cooler} from './garage.js';
import {packingRoom} from './packingRoom.js';
import {approach,consignment,floor,length,stairs,waypoint} from './packingFloor.js';
import {crew,stance} from './packingCrew.js';
import {actorsBelow,changeLight} from './packingLight.js';
import {packingFight,lives} from './packingFight.js';
import {knockout} from './knockout.js';

const {PI,cos,sin,abs,hypot,min,max,exp,atan2}=Math;
const smooth=x=>(x=min(1,max(0,x)),x*x*(3-2*x));
const turn=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k;
const home=stairs(length);
const onFoot='WASD walk  ·  Drag to look  ·  E interact';

function counter(api){
 const hud=document.createElement('div');
 hud.className='packing';hud.hidden=true;
 hud.innerHTML='<div><span></span><output></output></div>';
 api.hud.append(hud);
 const label=hud.querySelector('output'),health=hud.querySelector('span');
 return (p,fight)=>{
   hud.hidden=!fight||fight.won||fight.lost;
   if(hud.hidden)return;
   const n=fight.guards.filter(g=>g.hp).length;
   const hint=(n===2?'2 guards':'1 guard')+(p.guard>.54?' · Guard up':'');
   if(label.value!==hint)label.value=hint;
   health.style.setProperty('--lives',100*p.hp/lives+'%');
   health.setAttribute('aria-label','Health '+p.hp+' of '+lives);
   hud.style.setProperty('--hit',api.reduced?'0':String(p.hurt*.97))
 }
}

// Same camera, player and car throughout the shop and the floor below it.
export function daydream(T,room,camera,api,hero,parcel,position,shutter,enamel,faces,upstairs){
 const shoes=Array.from({length:6},()=>new T.Vector3(50,0,50));
 const lights={shutter,loaded:{value:1},pendant:{value:new T.Vector3()},shoes:{value:shoes}};
 const {basement:set,pendant}=packingRoom(T,room,lights,enamel);
 const crewBelow=crew(T,set,faces,lights,api);
 const uniform=changeLight(hero.root,lights);
 const mark={x:consignment.x+1.063,z:consignment.z+.386};
 const close=new T.PerspectiveCamera(),lookAt=new T.Vector3();
 const box=cooler(T,set);box.position.set(mark.x-.685,.777,consignment.z);box.rotation.y=PI/2;
 actorsBelow(box,lights);
 // Link the jacket and the room on separate frames after the crew
 // arrives. Only the first step needs to borrow the player's materials.
 let jacket,warm,ready=false;
 function prime(renderer,light){
   if(ready)return;
   if(!warm){
     if(active){jacket?.return();ready=true;return}
     if(!crewBelow.ready)return;
     if(!jacket){
       jacket=light.firstFigure(renderer,camera,hero.root);
       uniform.wear(true);
       try{jacket.next()}finally{uniform.wear(false)}
       return
     }
     warm=light.firstFigure(renderer,camera,set);
     warm.next()
   }else if(jacket.next().done&&warm.next().done){jacket=warm=null;ready=true}
 }
 const person={...home};
 const from=new T.Vector3(),gaze=new T.Quaternion(),lens=new T.PerspectiveCamera();
 const status=counter(api);
 let active=false,direction=0,d=0,manual=0,heading=0,pitch=0,boom=0,join=0,oldFov=0;
 let fight,loss,returning=false,lift=0,call=0,stepSound=0;
 const atStair=()=>hypot(person.x-home.x,person.z-home.z)<1.6;
 const near=()=>hypot(person.x-consignment.x,person.z-consignment.z)<1.833;
 const carrying=()=>api.has('parcel')&&!api.has('boss');
 const cleared=()=>api.has('daydream-clear')||api.has('parcel')||api.has('boss');
 function world(out,x,y,z){return out.set(origin-z,y,shopDoor.z+x)}
 function sound(kind,gain,source){
   const x=source.x-person.x,z=source.z-person.z;
   const dist=hypot(x,z);
   api.foley(kind,gain/(1+dist*dist*.026),(cos(heading)*x-sin(heading)*z)/max(1.93,dist))
 }
 function lead(){
   from.copy(camera.position);gaze.copy(camera.quaternion);
   oldFov=camera.fov;join=api.reduced||!api.motion.amount?0:1
 }
 function reverse(sign){
   direction=sign;returning=false;
   status();
   api.clear();api.buttons('stairs');api.vehicle('','Drag to look  ·  E turn around');
   api.note('');api.prompt(direction>0?'Go back up':'Go back down')
 }
 function begin(){
   active=true;d=manual=lift=heading=stepSound=0;
   api.stopVoice();uniform.wear(true);
   reverse(1);lead()
 }
 function ascend(){
   if(loss||lift)return;
   if(direction){if(direction>0)reverse(-1);return}
   if(hypot(person.x-home.x,person.z-home.z)>.15){
     returning=true;api.prompt('');api.clear();return
   }
   d=length;manual=0;lead();reverse(-1)
 }
 function reset(){
   active=false;direction=join=lift=0;returning=false;
   shoes[0].set(50,0,50);uniform.wear(false);
   if(loss){loss.dispose();loss=null}
   Object.assign(person,home);fight=packingFight(person,cleared(),sound);
   status();api.clear();api.prompt('');api.buttons('city');api.vehicle('',onFoot)
 }
 function command(name){
   if(loss||lift)return;
   if(direction){if(name==='use')reverse(-direction);return}
   if(name==='swing'||name==='primary'){returning=false;fight.strike()}
   if(name!=='use')return;
   if(returning){returning=false;return}
   if(atStair())return ascend();
   if(carrying())return ascend();
   if(!near()||api.has('parcel'))return;
   if(!fight.won){api.note('Deal with the guards first.',1.83);return}
   lift=.001;api.clear();api.prompt('');api.note('')
 }
 function pose(dt,t,speed,hand=0,raise=0){
   world(position,person.x,person.y,person.z);
   hero.root.position.copy(position);hero.root.rotation.y=person.yaw-PI/2;
   hero.update(dt,t,speed,0,0,0,0,hand,person.down);
   if(!direction)stance(hero,person,dt,fight.engaged&&!fight.won);
   shoes[0].set(person.x,0,person.z);
   parcel.box.visible=carrying();
   if(parcel.box.visible||lift)parcel.hold(hand,raise,lift)
 }
 function frame(dt,fov){
   join=max(0,join-dt*2.31);
   const a=smooth(join);
   camera.position.copy(lens.position).lerp(from,a);
   camera.quaternion.copy(lens.quaternion).slerp(gaze,a);
   camera.fov=fov+(oldFov-fov)*a;camera.updateProjectionMatrix()
 }
 function prepare(dt,t){
   if(!crewBelow.ready)crewBelow.recruit();
   box.visible=!api.has('parcel')&&!api.has('boss');
   lights.loaded.value=box.visible?1:0;
   if(!crewBelow.ready)return;
   if(!fight)fight=packingFight(person,cleared(),sound);
   // Packing tape, paper and a carton going onto the steel bench.
   if(!direction&&active)return;
   crewBelow.work(dt,t,fight.engaged);crewBelow.place(dt,t,fight);
   if(direction&&d>2.1&&(stepSound-=dt)<=0){
     const top=call++%3;
     stepSound=[.87,.46,.91][top];
     sound(['receipt','paper','plastic'][top],min(1,.08+d/11),{x:top?-2:4,z:2.51})
   }
 }
 function steps(dt,t,input){
   const rate=api.reduced?4.03:input.boost?4.72:3.09;
   const previous=d;
   if(input.z<-.46&&direction>0)reverse(-1);
   d=min(length,max(0,d+direction*rate*dt));
   const point=stairs(d);
   const ahead=stairs(d+direction*.31);
   const a=ahead.yaw+(direction<0?PI:0);
   heading=api.reduced?a:turn(heading,a,1-exp(-dt*12));
   manual=max(-.78,min(.78,manual-(input.lookX||0)*.0049));
   if(!input.lookX)manual*=exp(-dt*2.9);
   Object.assign(person,point);person.yaw=heading;
   pose(dt,t,abs(previous-d)/max(dt,.001));
   const slope=smooth((d-1.51)/1.55)*smooth((9.04-d)/1.8);
   const eye=1.593+.017*sin(point.step*PI)*api.motion.amount;
   world(lens.position,point.x,point.y+eye,point.z);
   lens.rotation.set(-.136-(direction>0?.474:-.49)*slope,heading+manual-PI/2,0,'YXZ');
   frame(dt,camera.aspect<.85?81:72);
   hero.root.visible=camera.position.distanceToSquared(lens.position)>1.21;
   if(Math.floor(d/.61)!==Math.floor(previous/.61))api.foley(slope>.12?'metal':'stone',.68);
   if(d<=0&&direction<0){
     reset();upstairs(false);
     return
   }
   if(d>=length&&direction>0){
     direction=0;pitch=-.167;heading=PI*.5;boom=0;person.yaw=heading;
     api.vehicle('',fight.won?onFoot:'WASD move  ·  X strike  ·  Space guard');
     api.buttons(fight.won?'stairs':'packing');
     api.prompt('Back upstairs')
   }
 }
 function follow(dt){
   const mobile=camera.aspect<.85;
   const dist=mobile?3.93:3.35;
   const side=mobile?.11:.217;
   const a=sin(heading)+cos(heading)*side,b=cos(heading)-sin(heading)*side;
   let free=dist;
   for(let s=.085;s<dist;s+=.085){
     const x=person.x+a*s,z=person.z+b*s;
     if(x< -5.415||x>7.664||z< -4.72||z>4.074||z>-.36&&x>6.719){
       free=max(0,s-.142);break
     }
   }
   boom=min(free,boom+(free-boom)*(1-exp(-dt*6.37)));
   const y=min(2.314,max(1.36,1.674-sin(pitch)*boom+.234*smooth(boom/.8)));
   world(lens.position,person.x+a*boom,floor+y,person.z+b*boom);
   const drop=loss?.31*smooth(person.down.time/.72):0;
   const shock=api.reduced?0:person.hurt*api.motion.amount;
   lens.rotation.set(pitch-drop-.062*smooth(boom/2)+.046*shock,heading-PI/2,.026*shock*person.side,'YXZ');
   hero.root.visible=boom>.827;
   const closeup=api.reduced?0:api.motion.amount*smooth(lift/.37)*smooth((1.19-lift)/.48);
   if(closeup){
     world(close.position,-2.791,floor+1.66,-1.341);
     close.lookAt(world(lookAt,-4.102+smooth((lift-.45)/.48)*.387,floor+1.089,.198));
     lens.position.lerp(close.position,closeup);
     lens.quaternion.slerp(close.quaternion,closeup)
   }
   frame(dt,(mobile?78:66)-(mobile?16:29)*closeup)
 }
 function update(dt,t,input){
   pendant(dt,api.reduced);
   lights.loaded.value=box.visible?1:lift?1-smooth((lift-.422)/.171):0;
   if(direction)return steps(dt,t,input);
   const {x,z}=person;
   const forward=input.z||0,side=input.x||0;
   if(side||forward||input.lookX||input.lookY)returning=false;
   if(!loss&&!lift){
     heading-=(input.lookX||0)*.0049;
     pitch=max(-.63,min(.29,pitch-.003*(input.lookY||0)))
   }
   const run=dt*(input.boost?5.6:3.58)/max(1,hypot(side,forward));
   let dx=run*(side*cos(heading)-forward*sin(heading));
   let dz=run*(-side*sin(heading)-forward*cos(heading));
   if(returning){
     const next=waypoint(person,home),a=next.x-x,b=next.z-z;
     const k=min(1,dt*3.59/max(.001,hypot(a,b)));
     dx=a*k;dz=b*k;
     heading=turn(heading,atan2(-a,-b),1-exp(-dt*6.42))
   }
   const won=fight.won;
   fight.update(dt,lift?0:dx,lift?0:dz,input.jump,input.firing);
   const alert=fight.engaged&&!fight.lost&&!fight.won;
   crewBelow.work(dt,t,fight.engaged);crewBelow.place(dt,t,fight);
   if(fight.lost&&!loss){
     returning=false;api.prompt('');api.note('');
     loss=knockout(api,'Back to the shutter')
   }
   if(loss&&loss.update(dt)){
     loss=null;reset();
     upstairs(true);return
   }
   if(!won&&fight.won){
     api.remember('daydream-clear');api.note('The pink cooler is under the lamp.',2.65);
     api.buttons('stairs');api.vehicle('',onFoot)
   }
   let hand=0,raise=0;
   if(lift){
     // Step up to the handle before changing parents. Clear the lip of
     // the bench before lowering the cooler to the walking pose.
     if(lift<.011){
       const dest=waypoint(person,mark);
       approach(person,dest.x,dest.z,dt*3.37);
       if(hypot(person.x-mark.x,person.z-mark.z)<.002)lift=.012
     }
     if(lift>=.011){
       lift+=dt*(api.reduced?3:1);
       person.x=mark.x+.519*smooth((lift-.46)/.343)
     }
     person.yaw=turn(person.yaw,PI/2,1-exp(-dt*18));
     person.speed=hypot(person.x-x,person.z-z)/max(.001,dt);
     const grip=smooth((lift-.051)/.367)*smooth((1.033-lift)/.436);
     hand=.59*grip;raise=.57*grip+.106*smooth((lift-.422)/.158)*smooth((.811-lift)/.231);
     if(lift>=.422&&!api.has('parcel')){
       box.visible=false;api.foley('switch',.96);
       pendant(0,api.reduced,.624);
       api.discover('parcel','Take the cooler to Boris at the Volga.')
     }
     if(lift>1.19)lift=0
   }
   pose(dt,t,person.speed,hand,raise);
   if(hero.root.userData.footfall)api.foley('stone',.77);
   if(alert&&!input.lookX&&!side&&!forward&&!returning){
     const target=fight.guards.find(g=>g.hp);
     const aim=atan2(person.x-target.x,person.z-target.z);
     if(hypot(person.x-target.x,person.z-target.z)<2.76)
       heading=turn(heading,aim,1-exp(-dt*3.79))
   }
   follow(dt);status(person,fight);
   if(loss||lift)return;
   if(returning&&hypot(person.x-home.x,person.z-home.z)<.141){ascend();return}
   if(person.z< -4.43&&person.x>6.06&&dz<0){
     // Pick up the upward walk at the foot of the steps.
     d=length-.59*PI/2+person.z+.89;manual=0;lead();reverse(-1);return
   }
   api.prompt(returning?'Stop walking':atStair()?'Back upstairs':carrying()?'Carry upstairs':near()&&fight.won&&!api.has('parcel')?'Take Daydream':'')
 }
 function dispose(){jacket?.return();warm?.return();uniform.dispose();loss?.dispose()}
 return {set,get ready(){return ready},begin,reset,command,update,ascend,prepare,prime,dispose,get active(){return active},get depth(){return active?smooth((d-.6)/7):0},get lost(){return !!loss}}
}

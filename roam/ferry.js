import {approach,carDoor,seated} from './carDoor.js';

const {min,max,cos,sin,hypot,atan2,exp,abs}=Math;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const landing={x:-25.8,z:-60.1};

// Zia takes the door opposite Keith. The same pavement, hinge clearance
// and standing space tests apply on either side, including a change of car.
export function ferryGuest(zia,road,api){
 const {root}=zia,a=root.position,scale=root.scale.clone(),where=a.clone();
 const eye=a.clone(),aim=a.clone();
 let cab=null,side=0,door=null,way=null,leaving=false,retry=0,warned=false,frame=0,tracking=false;
 function sit(car,s){
   if(cab&&cab!==car)cab.door(side,0,0,true);
   cab=car;side=s;
   if(car)car.door(side,0,1,true)
 }
 function transfer(car,hand,out,drop=false){
   where.copy(a);
   const next=carDoor(road,where,car,out,car.root.rotation.y,zia,api,null,null,hand);
   if(!next)return false;
   if(drop){
     // Walk to the shore round the nearest *clear* bumper, not through
     // the bonnet. Traffic yields to the same path from the other side.
     for(const z of [-59,-61.5,-56.5]){
       const route=approach(road,{x:-9,z},car,hand,false);
       if(route){way=route.reverse().slice(1);break}
     }
     if(!way)return false;
     way.push(landing);tracking=true
   }
   zia.pause=zia.fright=zia.alarm=0;
   door=next;side=hand;leaving=drop;warned=false;
   return true
 }
 function driver(change){
   if(door||way||zia.down)return;
   if(change.exit){
     if(cab===change.car&&side!==change.side)transfer(cab,side,true)
   }else if(cab){
     if(cab!==change.car)transfer(cab,side,true);
     else if(side===change.side)sit(cab,-change.side)
   }else if(dist(a,change.car.root.position)<9)transfer(change.car,-change.side,false)
 }
 function walk(dt,t,goal,stop,pace){
   const d=dist(a,goal),course=atan2(a.x-goal.x,a.z-goal.z);
   let step=min(dt*pace,max(0,d-stop));
   if(step){
     let moved=false;
     for(const shift of [0,.42,-.42,.98,-.98,1.46,-1.46]){
       const yaw=course+shift,x=a.x-sin(yaw)*step,z=a.z-cos(yaw)*step;
       if(!road.safe(x,z))continue;
       a.set(x,0,z);moved=true;
       root.rotation.y+=atan2(sin(yaw-root.rotation.y),cos(yaw-root.rotation.y))*(1-exp(-dt*16));
       break
     }
     if(!moved)step=0
   }
   zia.update(dt,t,dt?step/dt:0);
   if(root.userData.footfall&&dist(a,eye)<8)api.foley(a.x< -8?'wood':'stone',.28)
 }
 function tick(dt,t,p,car,speed,turn,driver){
   root.visible=dist(a,p)<55;
   if(!door&&!way&&car&&car!==cab&&!driver&&abs(speed)<.28&&dist(a,p)<9){
     retry=max(0,retry-dt);
     if(!retry&&!(cab?transfer(cab,side,true):transfer(car,-car.side,false))){
       retry=.28;
       if(!warned){api.note('Pull forward a little so Zia can get in.',2);warned=true}
     }
   }
   if(door){
     if(driver?.cancelled)door.cancel();
     const done=door.tick(dt,t);
     if(!door.walking)root.scale.multiply(scale);
     if(!done)return false;
     const off=door.exit!==door.cancelled;
     sit(off?null:door.car,door.side);
     if(off)root.scale.copy(scale);
     door=null;
     if(leaving){leaving=false;return true}
   }
   if(cab){
     zia.update(dt,t);seated(zia,cab,turn,side);
     root.scale.multiply(scale);
     zia.head.rotation.y+=side*(.15+.09*sin(t*2.2));
     for(const {arm,elbow} of zia.limbs){arm.rotation.x=.23;elbow.rotation.x=1.34}
   }else if(way){
     walk(dt,t,way[0],0,3.1);
     if(dist(a,way[0])<.08){
       way.shift();
       if(!way.length){way=null;zia.x=landing.x;zia.z=landing.z;zia.wave=1}
     }
   }else if(!zia.down)walk(dt,t,p,car?2.7:3.45,min(5.8,1.5+.58*dist(a,p)));
   return false
 }
 function follow(camera,dt,p,car,input){
   // Keep the ticket handoff in view. Looking or moving returns control
   // immediately. Stay on the player's side of the kerb.
   if(!car||input.x||input.z||input.lookX||input.lookY)tracking=false;
   const playing=tracking&&(leaving||way);
   const w=playing?min(1,max(0,(13-dist(a,p))/6)):0;
   frame+=(w*api.motion.amount-frame)*(1-exp(-dt*(playing?3.6:11)));
   eye.copy(camera.position);
   if(frame<.001)return;
   aim.set(0,0,-1).applyQuaternion(camera.quaternion).multiplyScalar(5).add(eye);
   const yaw=car?.root.rotation.y||0;
   eye.set(p.x+sin(yaw)*4.38+cos(yaw)*side*2.16,2.46,p.z+cos(yaw)*4.38-sin(yaw)*side*2.16);
   camera.position.lerp(eye,frame);
   eye.set(a.x,1.05,a.z);
   camera.lookAt(aim.lerp(eye,frame))
 }
 return {
   driver,tick,follow,seat:sit,
   get busy(){return !!door},get walking(){return !!way},get aboard(){return cab},
   reserve:b=>door?.reserve(b),drop:()=>cab&&transfer(cab,side,true,true),
   cancel(){if(!leaving)door?.cancel()}
 }
}

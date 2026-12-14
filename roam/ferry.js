import {approach,carDoor,seated} from './carDoor.js';

const {min,max,cos,sin,hypot,atan2,exp,abs}=Math;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const landing={x:-25.8,z:-60.1};

// Zia takes the door opposite Keith. The same pavement, hinge clearance
// and standing space tests apply on either side, including a change of car.
export function ferryGuest(zia,road,api){
 const {root}=zia,a=root.position,scale=root.scale.clone(),where=a.clone();
 const eye=a.clone(),aim=a.clone();
 let detail=0,parked=null;
 let cab=null,side=0,door=null,way=null,handoff=0,leaving=false,retry=0,warned=false,frame=0,tracking=false;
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
     const off=door.exit!==door.cancelled,doorCar=door.car;
     sit(off?null:door.car,door.side);
     if(off)root.scale.copy(scale);
     door=null;
     if(leaving){leaving=false;handoff=2;parked=doorCar;return true}
   }
   if(cab){
     zia.update(dt,t);seated(zia,cab,turn,side);
     root.scale.multiply(scale);
     zia.head.rotation.y+=side*(.15+.09*sin(t*2.2));
     for(const {arm,elbow} of zia.limbs){arm.rotation.x=.23;elbow.rotation.x=1.34}
   }else if(way){
     if(handoff){
       // Keep the near arm above the door sill. If Keith pulls away or
       // gets out early, she keeps walking. The ticket has already cleared.
       handoff=car===parked&&abs(speed)<.38?max(0,handoff-dt):0;
       parked.lowerGlass?.(side,min(1,(2-handoff)*4.4,handoff*2.85));
       if(handoff<=.61&&zia.ticket.visible){
         zia.ticket.visible=false;api.foley('paper',.75,side*.4)
       }
       if(handoff){
         const w=min(1,(2-handoff)*1.54,handoff*1.86),reach=sin(w*1.57);
         const yaw=car.root.rotation.y;
         const step=min(.45,max(0,.49-(a.x-p.x)*sin(yaw)-(a.z-p.z)*cos(yaw)));
         const move=min(dt, max(0,(side>0?.25:.44)-step));
         const x=a.x-move*sin(yaw),z=a.z-move*cos(yaw);
         const clear=road.safe(x,z);
         if(clear)a.set(x,0,z);
         zia.update(dt,t,clear&&move>.001?.79:0);
         root.rotation.y=car.root.rotation.y+side*(1.09+(side>0?.22:.023)*reach);
         zia.body.rotation.x-=.422*reach;
         zia.head.rotation.x+=.157*reach;
         const {arm,elbow}=zia.limbs[1];
         arm.rotation.x+=(1.217+(car.roof-1.185)*1.28-arm.rotation.x)*reach;
         arm.rotation.z+=(-.029-arm.rotation.z)*reach;
         arm.rotation.y+=(-.124-arm.rotation.y)*reach;
         elbow.rotation.x+=(.56-elbow.rotation.x)*reach;
         elbow.rotation.z+=(-.119-elbow.rotation.z)*reach;
         return false
       }
     }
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
   detail+=((playing&&handoff?.905:0)-detail)*(1-exp(-dt*(handoff?4.67:3.12)));
   eye.copy(camera.position);
   if(frame<.001)return;
   aim.set(0,0,-1).applyQuaternion(camera.quaternion).multiplyScalar(5).add(eye);
   const yaw=car?.root.rotation.y||0;
   eye.set(p.x+sin(yaw)*4.38+cos(yaw)*side*2.16,2.46,p.z+cos(yaw)*4.38-sin(yaw)*side*2.16);
   if(detail>.001){
     // Follow her hand to the glass from the rear quarter, in third person.
     eye.x+=(a.x+sin(yaw)*1.47-cos(yaw)*side*.69-eye.x)*detail;
     eye.y+=(1.49-eye.y)*detail;
     eye.z+=(a.z+cos(yaw)*1.47+sin(yaw)*side*.69-eye.z)*detail
   }
   camera.position.lerp(eye,frame);
   eye.set(a.x-cos(yaw)*side*.28*detail,1.05+.188*detail,a.z+sin(yaw)*side*.28*detail);
   camera.lookAt(aim.lerp(eye,frame))
 }
 return {
   driver,tick,follow,seat:sit,
   get busy(){return !!door},get walking(){return !!way},get aboard(){return cab},
   reserve:b=>door?.reserve(b),drop:()=>cab&&transfer(cab,side,true,true),
   cancel(){if(!leaving)door?.cancel()}
 }
}

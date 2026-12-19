import {settle} from './cityPeople.js';
import {streetFall} from './streetFall.js';

const {abs,atan2,cos,exp,hypot,max,min,sin}=Math;

// Street actions address the live instance positions. Trams screen the
// people inside. A passenger on the platform is a pedestrian again.
export function pedestrians(group){
 const actors=group.filter(n=>!n.car);
 for(const n of actors){
   n.index=n.key;
   n.root={position:n,scale:n.scale,userData:{commuter:true},
     get visible(){return Number.isFinite(n.x)&&(!n.transfer||abs(n.x)>3.53||!!n.down)&&(!n.guest?.hide||!!n.down)},
     rotation:{get y(){return n.yaw},set y(v){n.yaw=v}}}
 }
 return actors
}

// Stop advancing a person's regular route until they get back. In particular,
// do not let the next crosswalk cycle or tram teleport a fallen passenger.
export function respond(n,dt,street){
 if(!n.down&&!n.fright&&!n.retreat)return false;
 const ground=street.ground;
 const free=(x,z)=>!street.blocked(x,z)&&abs(ground(x,z)-n.y)<.38;
 n.fright=max(0,(n.fright||0)-dt);
 if(!n.retreat)n.retreat={x:n.x,y:n.y,z:n.z,path:[],bend:0};
 const back=n.retreat;
 if(n.down){
   if(settle(n,dt,free,ground)){
     n.speed=n.pace=0;
     if(n.guest?.place!=null)n.guest.fallen=true;
     return true
   }
   if(n.guest?.place!=null)n.guest.fallen=false;
   n.down=null
 }
 const flight=n.flight;
 if(flight){
   if(flight.delay>0)flight.delay-=dt;
   else flight.run-=dt;
   if(flight.run<=0)n.flight=null
 }
 // On the bleachers and in the queue, duck in place. In the open,
 // spread out and follow a clear tangent when a shopfront gets in the way.
 const running=flight&&flight.delay<=0&&flight.run>0&&!n.step&&n.guest?.place==null&&!n.transfer;
 const returning=!n.fright;
 const mark=back.path.at(-1)||back;
 const dx=returning?mark.x-n.x:running?n.x-flight.x:0;
 const dz=returning?mark.z-n.z:running?n.z-flight.z:0;
 const d=hypot(dx,dz),rate=1-exp(-dt*9);
 const angle=atan2(dx,dz),s=(n.key%2?1:-1);
 const walk=returning?1.81:running?3.33+.213*(n.key%5):0;
 const step=min(d,walk*dt);
 if(step>.00001){
   for(const offset of returning?[0]:[0,s*.77,-s*.77,s*1.41,-s*1.41]){
     const dir=angle+offset,x=n.x+sin(dir)*step,z=n.z+cos(dir)*step;
     if(!returning&&!free(x,z))continue;
     if(!returning&&offset!==back.bend){
       back.path.push({x:n.x,z:n.z});back.bend=offset
     }
     n.x=x;n.z=z;n.y=ground(x,z);
     const turn=dir+Math.PI-n.yaw;
     n.yaw+=atan2(sin(turn),cos(turn))*rate;
     break
   }
 }
 if(returning){
   if(d<=step+.002){
     if(back.path.length){back.path.pop();return true}
     n.x=back.x;n.y=back.y;n.z=back.z;
     n.speed=n.pace=n.brace=n.attention=0;
     n.retreat=null;n.flight=null;n.startled=false;
     return false
   }
 }else{
   n.attention=1;n.glance=s*.72;
   n.brace=((n.brace||0)+(1-(n.brace||0))*rate);
   n.gaze=-.33;n.look=0
 }
 n.speed=walk;n.pace=min(1,walk*.71);n.phase=(n.phase+walk*dt*4.38)%(2*Math.PI);
 return true
}

// One reusable skeleton per instanced crowd. Copy the same hip, shoulder,
// wrist and knee solution as the port actors into the existing batches.
export function fallenJoints(T){
 const joint=()=>new T.Object3D();
 const pose={pelvis:joint(),body:joint(),head:joint(),
   limbs:[-1,1].map(s=>({s,hip:joint(),knee:joint(),shoe:joint(),arm:joint(),elbow:joint()}))};
 const joints=[pose.pelvis,pose.body,pose.head,...pose.limbs.flatMap(l=>[l.hip,l.knee,l.shoe,l.arm,l.elbow])];
 return n=>{
   for(const part of joints)part.rotation.set(0,0,0);
   for(const part of [pose.pelvis,pose.body])part.position.set(0,n.seat||1.017,0);
   pose.head.position.set(0,.678,-.019);
   for(const {s,hip,knee,shoe,arm,elbow} of pose.limbs){
     hip.position.set(s*.102,1.017,0);knee.position.set(0,-.457,0);shoe.position.set(0,-.457,0);
     arm.position.set(s*.202,.453,0);elbow.position.set(0,-.31,0);
     if(n.seat){hip.rotation.x=1.48;knee.rotation.x=-1.48}
   }
   streetFall(pose,n.down);
   for(const part of joints)part.updateMatrix();
   return pose
 }
}

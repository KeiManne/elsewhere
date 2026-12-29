import {officeTake} from './officeTake.js';
import {studioCast} from './studioCast.js';
import {frontage,fastlaneDoor,storey,climb,length,lip,backWall} from './palms.js';
import {bench,deskSeats} from './studioBench.js';
import {lounge} from './sunroom.js';
import {officeRoom} from './officeRoom.js';
import {carDistance} from './pitBay.js';

const {cos,sin,PI,min,max,hypot,atan2,exp}=Math;
const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x));
const turn=(a,b,k)=>a+k*atan2(sin(b-a),cos(b-a));
const stepOff=climb(length),street=fastlaneDoor.x-frontage;

export function walkable(x,z){
 if(x< -5.568||x>5.51||z> -1.532||z<backWall+(Math.abs(x)>3.4?.878:.529))return false;
 if(x> -1.06&&x<lip+.224&&z> -7.322&&z< -4.784)return false;
 if(Math.abs(x-.086)<.382&&z< -4.58&&z> -5.316)return false;
 if(z< -7.9&&carDistance(x,z)<.23)return false;
 const dx=lounge.x-x,dz=lounge.z-z;
 if(dx>-.622&&dz>-.276&&hypot(dx,dz)<2.822)return false;
 if(hypot(x-.767,z+4.16)<.4||hypot(x-5.75,z+1.547)<.53||hypot(x-5.84,z+6.786)<.51)return false;
 if(Math.abs(x-bench.x)<bench.w/2+.22&&Math.abs(z-bench.z)<bench.d/2+.21)return false;
 for(const p of deskSeats)if(hypot(x-p.x,z-p.z)<.623)return false;
 return true
}

// Keep the street running below the windows, including your own car.
export function office(T,scene,camera,api,doors){
 const pos=new T.Vector3(),from=new T.Vector3(),rotation=new T.Quaternion();
 let shoot,building,hiring,linking,interior;
 let crew,upTime=0;
 let room=null,prepared=false,active=false,route=0,d=street,elapsed=0;
 let x=0,z=0,yaw=0,pitch=0,pan=0,fov=65,angle=0,previous=0,foot=0,hero;
 // Start only after the player chooses the door. Finish the stairs
 // before the door opens and seat one colleague per frame on the way up.
 function approach(){
   if(!room&&!building)building=officeRoom(T,scene)
 }
 function furnish(){
   const part=building.next();
   if(!part.done)return;
   room=part.value;building=null;
   prepared=false;
   hiring=studioCast(T,room.root,api,room.light)
 }
 function seat(){
   const part=hiring.next();
   if(!part.done)return;
   crew=part.value;hiring=null;
   shoot=officeTake(T,room,crew,camera,api,scene.userData);
   if(active)shoot.open()
 }
 function prepare(renderer,light){
   if(building){
     // Link the loft while the player walks from the kerb to the handle.
     // There may be only nine display frames on a 30 Hz screen.
     const start=performance.now();
     do{furnish()}while(building&&performance.now()-start<4);
     if(!room)return
   }
   // Entering directly at the handle can finish the room between frames.
   // Depth comparison needs an allocated target even with nobody in range.
   if(room&&!prepared){
     room.light.prepare(renderer);
     prepared=true;
     interior=light.firstFigure(renderer,camera,room.root);
     interior.next();
     return
   }
   if(interior){
     // Give the driver a frame to link. Collect the small programs together,
     // but never spin on a GPU fence or hold up a footstep for the whole set.
     const start=performance.now();
     do{
       const step=interior.next();
       if(step.done)interior=null;
       if(step.value==='linking')break
     }while(interior&&performance.now()-start<2)
   }
   if(hiring&&active){
     seat();
     if(crew)linking=light.firstFigure(renderer,camera,crew.company)
   }
   // Keep the company behind the stairwell until the materials are linked.
   if(linking&&linking.next().done){
     linking=null;crew.company.visible=true
   }
   if(active&&crew?.company.visible)room.light.shadow(renderer,camera,crew.members)
 }
 // Keep the landing in memory while someone turns back on the kerb.
 // Further down the street the next interior needs those texture slots.
 function retire(){
   if(!room||active)return;
   const old=room.root;
   room.projector.retire?.();
   old.traverse(o=>{
     for(const m of [].concat(o.material||[])){
       const clearVideo=tex=>{
         const el=tex?.image;
         if(el&&el.tagName==='VIDEO'){
           el.pause();el.onerror=null;el.preload='none';el.srcObject=null;
           el.removeAttribute('src');el.load();
           tex.dispose?.()
         }
       };
       for(const v of Object.values(m))if(v?.isTexture)clearVideo(v);
       for(const u of Object.values(m.uniforms||{}))if(u?.value?.isTexture)clearVideo(u.value)
     }
   });
   dispose();api.retire(old);
   room=hiring=crew=shoot=linking=null
 }
 function dispose(){
   building?.return();hiring?.return();linking?.return();interior?.return();interior=null;
   room?.light.dispose();room?.projector.stop();doors.open(0)
 }
 function join(){
   elapsed=0;from.copy(camera.position);rotation.copy(camera.quaternion);fov=camera.fov
 }
 function reverse(step){
   route=step;join();
   api.clear();api.note('');if(shoot)shoot.reset();else api.stopVoice();api.buttons('stairs');
   api.vehicle('','Drag to look  ·  E turn around');
   api.prompt(step>0?'Back to the street':'Go back up')
 }
 function enter(actor){
   // A player already at the handle may not have had an approach frame.
   while(!room)furnish();
   upTime=0;
   doors.reveal(true);room.root.visible=true;shoot?.open();
   active=true;hero=actor;d=street;pan=foot=previous=0;
   reverse(1);api.foley('runner',.57)
 }
 function stand(){
   while(hiring)seat();
   crew.company.visible=true;
   x=stepOff.x;z=stepOff.z;yaw=stepOff.yaw-.59;pitch=-.116;
   pan=0;angle=yaw;route=0;foot=0;
   hero.root.visible=false;
   api.clear();api.buttons('stairs');api.vehicle('','WASD walk  ·  Drag to look  ·  E interact')
 }
 function home(){
   if(!route){stand();shoot.reset();api.prompt('Go downstairs');return}
   if(route>0)reverse(-1)
 }
 function leave(){
   room.projector.stop();room.root.visible=false;doors.reveal(false);
   active=false;hero.root.visible=true;hero=null;
   api.prompt('');api.clear();api.buttons('city');api.foley('runner',.43)
 }
 function atLanding(){return hypot(x-stepOff.x,z-stepOff.z)<1.157}
 function use(cmd){
   if(cmd!=='use'){if(!route)shoot.act(cmd);return}
   if(route){reverse(-route);return}
   if(atLanding()){
     down()
   }else shoot.act(cmd)
 }
 function down(){
   if(route>0)reverse(-1);
   else if(!route){d=length;previous=22;pan=0;reverse(-1)}
 }
 function view(dt,tilt){
   elapsed+=dt;
   const a=api.reduced?1:smooth(elapsed/(route<0?.79:.563));
   camera.position.set(frontage-z,pos.y,fastlaneDoor.z+x).lerp(from,1-a);
   camera.rotation.set(tilt,angle+pan-PI*.5,0,'YXZ');
   camera.quaternion.slerp(rotation,1-a);
   const lens=camera.aspect<.83?78:69;
   camera.fov=fov+(lens-fov)*a;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function update(dt,t,input){
   const dx=input.lookX||0,dy=input.lookY||0;
   hero.root.visible=false;
   upTime+=dt;
   room.breeze(api.reduced?0:t);
   if(route){
     const pace=api.reduced?3.53:2.284;
     d=max(street,min(length,d+route*pace*dt));
     const a=climb(d);x=a.x;z=a.z;pos.y=a.y+1.596;
     doors.open(smooth((d-street)*1.27)*(1-smooth((d-1.46)*1.31)));
     pan=max(-1.28,min(1.28,pan-dx*.0038));
     const lead=climb(d+.152*route);
     angle=lead.yaw+(route<0?PI:0);
     if(d>length-1.2&&route>0)angle-=.59*smooth((d-length+1.2)/1.2);
     const footfall=Math.floor(a.step+.5);
     if(footfall!==previous)api.foley('wood',footfall%2?.38:.33);
     previous=footfall;
     if(d>=length&&route===1){
       stand();api.prompt('Go downstairs')
     }
     view(dt,route<0?-.381:route===0?pitch:-.058);
     shoot?.step(dt,upTime,x,z,angle,input,true);
     if(d===street&&route===-1){leave();return true}
     return
   }
   if(!shoot.viewing){
     yaw-=dx*.0048;
     pitch=max(-1.501,min(1.29,pitch-dy*.0036));angle=yaw
   }
   const a=shoot.viewing?0:input.x||0,b=shoot.viewing?0:input.z||0;
   const pace=(input.boost?4.44:2.694)*dt/max(1,hypot(a,b));
   const u=pace*(cos(yaw)*a-sin(yaw)*b),v=-pace*(sin(yaw)*a+cos(yaw)*b);
   const sx=x,sz=z;
   if(walkable(x+u,z)&&crew.clear(x+u,z))x+=u;
   if(walkable(x,z+v)&&crew.clear(x,z+v))z+=v;
   const stride=hypot(x-sx,z-sz);foot+=stride;
   if(foot>.728){foot-=.728;api.foley('wood',.54)}
   pos.y=storey+1.596+.014*api.motion.amount*sin(foot*2*PI/.728);
   view(dt,pitch);
   shoot.step(dt,upTime,x,z,yaw,input,atLanding());
   if(atLanding())api.prompt(api.speaking?'':'Go downstairs')
 }
 return {get active(){return active},enter,approach,prepare,update,use,down,home,retire,
   get film(){return !route&&shoot?.note()},
   pauseFilm:()=>room?.projector.suspend(),
   replay:()=>{if(!route)shoot.replay()},listener:name=>shoot?.listener(name),
   dispose}
}

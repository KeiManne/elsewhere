// Flight over a local tangent plane. Positions and clearance are in metres,
// positive yaw points west, positive speed flies along the skiff's nose.
const {sin,cos,min,max,hypot,atan2,abs,exp,sqrt}=Math;
const clamp=(v,a,b)=>min(b,max(a,v));
const angle=a=>atan2(sin(a),cos(a));
const respond=(a,b,rate,dt)=>a+(b-a)*(1-exp(-rate*dt));
export function terrainFlight(x,z,yaw,height,clearance){
 const p={x,z,y:height(x,z),yaw,bank:0,pitch:0,altitude:0,speed:0,rate:0,climb:0,travel:0,lift:0,power:0};
 let guide=null,target=7,landing=false,committed=false,turn=0;
 function route(point){
   if(landing)return;
   guide=point;committed=false;
   target=point?16:clamp(p.altitude,5,105)
 }
 function land(point){
   guide=point;committed=true;landing=hypot(p.x-point.x,p.z-point.z)<1.8&&abs(p.speed)<6;target=4
 }
 function step(dt,input){
   p.travel+=dt;
   const lift=clamp((p.travel-.21)*1.42,0,1);
   p.lift=lift*lift*(3-2*lift);
   const {x,z}=p;
   let speed=0;
   if(guide&&!committed&&!landing&&p.travel>.62&&(input.x||input.z||input.jump||input.lookX||input.lookY))route(null);
   if(guide){
     const dx=x-guide.x,dz=z-guide.z,d=hypot(dx,dz);
     const aim=atan2(dx,dz);
     const error=angle(aim-p.yaw);
     // Brake along the remaining course, including the time it takes the
     // engine to respond. Go nose first even when the target is behind us.
     turn=clamp(error*3.8,-1.92,1.92);
     speed=min(85,sqrt(44*d),d*1.36)*clamp(1-abs(error)*.95,0,1);
     if(!guide.air&&d<1.4&&abs(p.speed)<4)landing=true;
     if(landing){
       const blend=1-exp(-dt*3.51);
       p.x-=dx*blend;p.z-=dz*blend;
       speed=0;turn=clamp(angle(guide.yaw-p.yaw)*3.91,-2.65,2.65)
     }
     target=landing?0:clamp(d*.29,4,17)
   }else{
     turn=clamp(-input.x*1.97-input.lookX*.0034/max(dt,.001),-3.6,3.6);
     target=clamp(target+(input.jump?32:0)*dt-input.lookY*.176,3.4,125);
     speed=input.z*(input.z<0?20:input.boost?122:46)
   }
   p.rate=respond(p.rate,turn,6.72,dt);
   p.yaw=angle(p.yaw+p.rate*dt);
   const acceleration=guide?38:input.boost?47:27;
   const diff=speed*p.lift-p.speed;
   const limit=(abs(speed)<abs(p.speed)?58:acceleration)*dt;
   p.speed+=clamp(diff*(1-exp(-dt*(landing?6.31:4.4))),-limit,limit);
   const dx=-sin(p.yaw),dz=-cos(p.yaw);
   if(!landing){p.x+=dx*p.speed*dt;p.z+=dz*p.speed*dt}
   const ground=height(p.x,p.z);
   const v=abs(p.speed),span=clamp(.68*v,9,71);
   // Keep the swept wingtips clear while yawing across a cliff. Both tips
   // trail the centre of lift, with one swinging down as we bank.
   let stern=ground;
   for(const side of [-1,1]){
     const x=p.x-dz*3.42*side-dx*1.41,z=p.z+dx*3.42*side-dz*1.41;
     stern=max(stern,height(x,z)+max(0,-side*sin(p.bank)*3.42));
   }
   let floor=stern;
   // Look ahead across the full span of the wings. Include the future
   // heading in a bank, so steering round a rim climbs before the turn.
   for(let i=0;i<=8;i++){
     const s=span*(i/8)**1.37*(p.speed<0?-1:1),a=p.yaw+.34*p.rate*s/max(v,1);
     const u=sin(a),w=cos(a);
     const rx=p.x-u*s,rz=p.z-w*s;
     const terrain=max(clearance(rx,rz),height(rx+4.19*w,rz-4.19*u),height(rx-4.19*w,rz+4.19*u));
     floor=max(floor,terrain-.287*abs(s))
   }
   const aim=guide?.air?max(guide.y,floor+3):floor+max(v*.133,target);
   const desired=landing?ground:ground+p.lift*(aim-ground);
   const delta=desired-p.y;
   p.climb=respond(p.climb,clamp(delta*4.51,landing?-12:-35,72),landing?9.2:7.16,dt);
   p.y+=p.climb*dt;
   const avoid=landing?0:max(0,max(stern,clearance(p.x,p.z))-ground+1.17)*p.lift;
   if(p.y<ground+avoid){p.y=ground+avoid;p.climb=max(0,p.climb)}
   p.altitude=p.y-ground;
   const tilt=landing?0:clamp(atan2(p.climb,max(10,v))*.55-clamp(diff*.005,-.12,.16),-.44,.42)*p.lift;
   p.pitch=respond(p.pitch,tilt,5.78,dt);
   p.bank=respond(p.bank,(landing?0:clamp(p.rate*sqrt(v)*.083,-.74,.74)),6.22,dt);
   p.power=respond(p.power,clamp(.17+.61*v/101+.31*min(1,max(0,diff*.062))+.026*max(0,p.climb),.15,1),8.6,dt);
   if(landing&&p.altitude<.056&&hypot(p.x-guide.x,p.z-guide.z)<.143&&abs(angle(p.yaw-guide.yaw))<.06){
     p.x=guide.x;p.z=guide.z;p.y=height(p.x,p.z);p.yaw=guide.yaw;
     p.altitude=p.pitch=p.bank=p.climb=p.speed=0;
     return true
   }
   return false
 }
 return {p,route,land,step,get guide(){return guide},get landing(){return landing||committed}}
}

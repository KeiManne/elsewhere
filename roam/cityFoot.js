// Street movement. Distances in metres. Camera yaw never sets Keith's facing directly.
const {sin,cos,hypot,atan2,min,max,abs,exp}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const wrap=x=>atan2(sin(x),cos(x));
export function cityFoot(surface){
 let x,z,wind,airtime,cooldown,grace,fallAge,impactAt;
 const s={reset,jump,step,surface,eye};
 let level,sway=0,dip=0;
 function eye(dt,height,motion,following){
   if(level==null||abs(height-level)>.36||!dt)level=height;
   level+=(height-level)*(1-exp(-dt*18));
   const amount=motion*(following?.48:1);
   sway+=((s.sway||0)*amount-sway)*(1-exp(-dt*16));
   dip+=((s.dip||0)*amount-dip)*(1-exp(-dt*19));
   s.shoulder=motion?sway:0;
   return level+(motion?dip:0)
 }
 function reset(yaw){
   x=z=wind=airtime=cooldown=grace=fallAge=impactAt=0;
   s.groundLift=null;level=null;dip=sway=s.sway=s.dip=s.shoulder=0;
   Object.assign(s,{yaw,pace:1,traction:1,alt:0,lift:0,load:0,turn:0,plant:0,speed:0,dx:0,dz:0,
     fall:0,side:1,hit:false,land:0,thump:false,drop:0,sideLoad:0})
 }
 reset(0);
 function jump(chase=false){
   if(wind||s.fall||cooldown)return;
   if(chase){if(!s.alt)s.lift=5.5;return}
   if(s.alt>0){
     // A second, deliberate press makes a bad landing playable on flat ground.
     if(airtime>.08&&hypot(x,z)>2.2)trip(false);
     return
   }
   wind=s.speed>3?.091:.135
 }
 function trip(wall){
   s.side=s.turn<-.03?-1:1;
   s.fall=.001;fallAge=impactAt=0;
   wind=s.load=0;
   if(wall){
     // Rebound into the space we just crossed. The street still checks each step.
     s.hit=true;x=sin(s.yaw)*3.8;z=cos(s.yaw)*3.8;
     s.lift=min(0,s.lift)
   }else{x*=.68;z*=.68}
 }
 function step(dt,input,heading,p,road,chase=false){
   const {boost}=input;
   s.thump=s.hit=false;s.land=0;
   cooldown=max(0,cooldown-dt);grace=max(0,grace-dt);
   const speed=hypot(x,z),stick=hypot(input.x,input.z),moving=stick>.02;
   const target=(boost?9:input.crouch&&!chase?1.62:5.25)*min(1,stick)*(chase?1:s.pace);
   const desired=moving?heading+atan2(-input.x,input.z):s.yaw;
   const delta=wrap(desired-s.yaw);
   const cutting=moving&&abs(delta)>1.78&&speed>2.3;
   const grounded=!s.alt&&!s.fall;
   const blend=1-exp(-dt*12);
   // The chest anticipates a change of direction. The outside foot brakes
   // before the hips can follow. Don't rotate the running cycle in midair.
   s.turn+=((grounded?clamp(delta,-1,1):0)-s.turn)*blend;
   s.plant+=((grounded&&(cutting||!moving)?min(1,speed/4):0)-s.plant)*blend;
   const turnRate=chase?21:s.alt?1.22:speed<1.6?17:cutting?9.6:10.4-speed*.52;
   if(!s.fall)s.yaw+=clamp(delta,-dt*turnRate,dt*turnRate);
   if(s.fall){
     fallAge+=dt;
     const drag=exp(-dt*(s.alt?1.7:5.8));
     x*=drag;z*=drag
   }else{
     const run=chase?target:target*max(0,cos(wrap(desired-s.yaw)*.83));
     const dir=chase?desired:s.yaw;
     const dx=-sin(dir)*run-x,dz=-cos(dir)*run-z;
     const accel=s.alt?3.6:cutting?36:run<speed?29:speed<3?24:boost?12:19;
     const share=chase?1:min(1,dt*accel*(grounded?s.traction:1)/(hypot(dx,dz)||1));
     x+=dx*share;z+=dz*share
   }
   let flight=dt;
   s.load=0;
   if(wind){
     flight=max(0,dt-wind);wind=max(0,wind-dt);
     s.load=sin(Math.PI*min(1,wind/(speed>3?.091:.135)));
     if(!wind)s.lift=5.08-.73*min(1,speed/8)
   }
   if(s.alt>0||s.lift>0){
     const g=chase?16:17.6;
     s.alt+=(s.lift-.5*g*flight)*flight;
     s.lift-=g*flight;airtime+=flight;
     if(s.alt<=0){
       s.land=-s.lift;s.alt=s.lift=airtime=0;cooldown=.15
     }
   }
   const px=p.x,pz=p.z;
   const result=road.move(p,x*dt,z*dt,null,heading);
   if(dt&&result.wall){
     const vx=(p.x-px)/dt,vz=(p.z-pz)/dt;
     // Contact can occur halfway through a step. Recover the surface normal
     // from the rejected displacement, then use the full approach velocity.
     const nx=x-vx,nz=z-vz,len=hypot(nx,nz);
     const lost=len>1e-5?max(0,(x*nx+z*nz)/len):0,square=lost>hypot(x,z)*.74;
     if(lost){x-=nx*lost/len;z-=nz*lost/len}
     if(!chase&&!s.fall&&!grace&&square&&lost>(s.alt>.08?4.1:7.05))trip(true)
   }
   if(s.fall){
     // Delay the ground pose and its sound until the character actually lands.
     if(!s.alt&&!impactAt)impactAt=fallAge+.32-min(.25,fallAge*.92);
     const ground=fallAge-impactAt;
     const pose=impactAt?.32+ground:min(.25,fallAge*.92);
     s.thump=s.fall<.32&&pose>=.32;
     s.fall=max(.001,pose);
     if(s.fall>=1.36){
       s.fall=0;x=z=0;grace=.68
     }
   }
   s.dx=x;s.dz=z;s.speed=hypot(x,z);
   const down=s.fall?clamp((s.fall-.08)/.27,0,1)*clamp((1.32-s.fall)/.49,0,1):0;
   s.drop+=(down*.49-s.drop)*(1-exp(-dt*11));
   s.sideLoad+=((s.fall?0:s.turn*min(1,s.speed/6))-s.sideLoad)*(1-exp(-dt*8));
   return result
 }
 return s
}

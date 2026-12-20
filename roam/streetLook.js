// A glance follows a person rather than the centre of the camera. The
// head arrives first. Tuck the near shoulder on a close pass, leaving the
// player's facing, collision body and planted feet entirely alone.
const {sin,cos,abs,atan2,hypot,exp,min,max}=Math;
const limit=(x,r=1)=>max(-r,min(r,x));
export function streetLook(T,{root,head,body,limbs},people){
 const gaze=new T.Vector3();
 let previous,age,yaw,pitch,shoulders,lean;
 function clear(){
   previous=null;age=yaw=pitch=shoulders=lean=0
 }
 clear();
 function step(dt,feet){
   if(!dt||!root.visible||feet.fall||feet.alt>.12)return clear();
   const p=root.position,a=root.rotation.y,u=sin(a),v=cos(a);
   let score=0,who=null,closest=1.04,tuck=0;
   for(const n of people){
     const b=n.root.position,x=b.x-p.x,z=b.z-p.z;
     if(abs(x)>5.5||abs(z)>5.5||abs(b.y-p.y)>1.16||!n.root.visible||n.down||n.root.userData.seated)continue;
     const forward=-x*u-z*v,side=x*v-z*u;
     if(forward<-.45)continue;
     const r=hypot(x,z),movement=min(1,feet.speed/2.7);
     if(r<closest&&abs(side)>.035){
       closest=r;
       tuck=Math.sign(side)*min(1,(1.04-r)*2.5)*movement
     }
     const performing=n.act?.focus;
     if(r>(performing?5.5:2.87)||r<.32||forward<.07*r&&previous!==n)continue;
     const interest=(performing?4:1)+(previous===n?.76:0)+.5*forward/r-.36*r;
     if(interest>score){who=n;score=interest}
   }
   let direction=0,tilt=0;
   if(who){
     age=who===previous?age+dt:0;
     const focus=who.act?.focus;
     if(focus)who.root.localToWorld(gaze.copy(focus));
     else{
       gaze.copy(who.root.position);
       gaze.y+=(who.seat?1.19:1.627)*who.root.scale.y
     }
     const x=gaze.x-p.x,z=gaze.z-p.z;
     const right=x*v-z*u,ahead=-x*u-z*v;
     const attention=focus?.97:.78*max(0,min(1,(1.43-age)*3));
     const strength=attention*max(0,1-.084*feet.speed-.56*abs(feet.turn));
     direction=limit(atan2(-right,max(.14,ahead)),1.17)*strength;
     tilt=limit(atan2(gaze.y-p.y-1.64,max(.38,hypot(x,z))),.69)*strength
   }
   previous=who;
   const turn=1-exp(-dt*(who?11:6.1));
   yaw+=(direction-yaw)*turn;pitch+=(tilt-pitch)*turn;
   shoulders+=(yaw*.24-shoulders)*(1-exp(-dt*5.89));
   lean+=(tuck-lean)*(1-exp(-dt*(tuck?14:7)));
   body.rotation.y+=shoulders-.194*lean;
   body.rotation.z+=.132*lean;
   head.rotation.y+=yaw-shoulders+.139*lean;
   head.rotation.x+=pitch;
   head.rotation.z-=.076*lean;
   if(abs(lean)>.001){
     const {arm,elbow}=limbs[lean>0?1:0];
     arm.rotation.x-=.17*abs(lean);arm.rotation.z-=.071*lean;
     elbow.rotation.x+=.52*abs(lean)
   }
 }
 return {step,clear}
}

import {earth,inOrbit} from './ephemeris.js';
import {lens} from './graphics.js';

const {sin,cos,max,min,round}=Math;
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};

// From a vertical take-off to the tangent of the survey orbit. The local
// east/up/back basis remains fixed. Turn the pilot and camera together.
export function launchArc(T,b,frame,yaw){
 const maxHeight=inOrbit(b)-b.r;
 const dir=new T.Vector3(-sin(yaw),0,-cos(yaw));
 const top=new T.Vector3(0,1,0);
 const up=top.clone(),ahead=dir.clone();
 const lift=top.clone(),forward=dir.clone();
 const arc={up,ahead,dir,lift,forward,yaw,speed:b.r*.134};
 arc.sample=time=>{
   const u=smooth((time-1.34)/1.86),reach=min(1,max(0,(time-1.34)/1.86));
   const angle=.1047*reach*reach;
   up.copy(top).multiplyScalar(cos(angle)).addScaledVector(dir,sin(angle));
   ahead.copy(dir).multiplyScalar(cos(angle)).addScaledVector(top,-sin(angle));
   lift.copy(up).applyMatrix3(frame.axes);
   forward.copy(ahead).applyMatrix3(frame.axes);
   arc.pitch=.96*smooth((time-.24)/1.22)*(1-smooth((time-1.81)/1.39));
   arc.angle=angle;
   arc.height=maxHeight*u;
   arc.orbit=u;
   return arc
 };
 return arc
}

export function launchFrom(T,b,frame,skiff,camera,course,basin,remote){
 const ship=skiff.root,base=ship.position.clone(),view=camera.quaternion.clone(),from=camera.position.clone();
 const {ground}=basin,body=ship.quaternion.clone();
 const yaw=course?.yaw??new T.Euler().setFromQuaternion(body,'YXZ').y;
 const arc=launchArc(T,b,frame,yaw),focus=new T.Vector3(),rise=new T.Vector3();
 const {dir,up,ahead}=arc;
 let elapsed=0,boost=0,altitude=0;
 const airborne=course&&course.altitude>2;
 // Continue the horizontal motion of the low pass, but check each metre
 // of the climb against the local relief before leaving the survey mesh.
 const momentum=airborne?course.speed:0;
 function step(dt,amount){
   elapsed+=dt;
   const t=elapsed;
   const {pitch,angle,height,orbit}=arc.sample(t);
   const board=remote?1:smooth(t/(course?.58:.91));
   const lean=smooth(t/.85);
   const dist=momentum*.46*(1-Math.exp(-t/.46))+31*max(0,t-.81)**2;
   ship.position.copy(base).addScaledVector(dir,dist);
   const {x,z}=ship.position;
   const floor=ground(x,z);
   const h=base.y+49*max(0,t-(airborne?0:.21))**2;
   ship.position.y=max(h,floor+(airborne?3.7:2.8*lean)-.11);
   ship.rotation.set(pitch-angle,yaw,0,'YXZ');
   if(lean<1)ship.quaternion.slerp(body,1-lean);
   if(airborne&&t<1.52){
     // The centreline can clear the cliff while the lower wing crosses it.
     for(const tip of [-3.42,-1.6,0,1.6,3.42]){
       rise.set(tip,tip?.71:.21,tip?Math.abs(tip)*.41:-1.42).applyQuaternion(ship.quaternion);
       const ledge=ground(x+rise.x,z+rise.z);
       ship.position.y=max(ship.position.y,ledge+.72-rise.y)
     }
   }
   altitude=max(0,ship.position.y+.11-floor);
   boost=(airborne?.61:0)+(airborne?.39:1)*smooth(t/.69)-orbit*(1-Math.sqrt(arc.speed/3700));
   rise.copy(up).multiplyScalar(cos(pitch)).addScaledVector(ahead,-sin(pitch));
   const shoulder=lens(camera.aspect,9.61,14.63)*(1-orbit)+(lens(camera.aspect,8.35,max(11.2,6.48/camera.aspect))+boost*1.21*amount)*orbit;
   const back=shoulder*cos(pitch)+(3.57+6.37*orbit)*sin(pitch);
   const above=(3.57+6.37*orbit)*cos(pitch)-shoulder*sin(pitch);
   camera.position.copy(ship.position).addScaledVector(ahead,-back).addScaledVector(up,above);
   camera.position.y=max(ground(camera.position.x,camera.position.z)+1.36,camera.position.y);
   camera.lookAt(focus.copy(ship.position).addScaledVector(rise,1.78+.68*orbit));
   if(board<1){
     camera.position.lerp(from,1-board);camera.position.y+=1.83*sin(board*Math.PI);
     camera.position.y=max(ground(camera.position.x,camera.position.z)+.53,camera.position.y);
     camera.quaternion.slerp(view,1-board)
   }
   camera.fov=lens(camera.aspect)+amount*orbit*boost*8;
   camera.updateProjectionMatrix();
   arc.metres=round(1000*height+(1-orbit)*altitude);
   return t>=3.2
 }
 function sky(u){
   const t=elapsed;
   u.veil.value=1-smooth((t-.65)/1.62);
   u.exclude.value=t<1.52?b.index-earth:-1;
   u.origin.value.copy(b.centre).addScaledVector(arc.lift,b.r+arc.metres*.001);
   focus.subVectors(camera.position,ship.position).applyMatrix3(frame.axes);
   u.origin.value.addScaledVector(focus,arc.orbit+(1-arc.orbit)*.001)
 }
 return {step,sky,arc,get power(){return boost},get above(){return altitude},get age(){return elapsed}}
}

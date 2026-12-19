// Each survey has an approach and a controllable pass. The path follows
// the same tilted planet and compass as the sky. Flight coordinates are km.
const {sqrt,cos,sin,max,min,exp,PI,abs}=Math;
const clamp=(v,a,b)=>min(b,max(a,v));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};

export const routes={
 jupiter:['Chase the storm','Great Red Spot',.582],
 saturn:['Skim the rings','Ice field',.135],
 uranus:['Follow the aurora','Polar lights',-.086],
 neptune:['Ride the jet stream','Jet stream',.359]
};

export function flyby(T,b,p,forward,lift){
 const origin=new T.Vector3(),frame=new T.Matrix4();
 const pose=new T.Quaternion().setFromRotationMatrix(frame.lookAt(origin,forward,lift));
 const desired=new T.Quaternion();
 const V=(...a)=>new T.Vector3(...a);
 const start=V().subVectors(p,b.centre),r0=start.length()/b.r;
 start.normalize();
 const angle=b.tilt*PI/180;
 const pole=V(sin(angle),cos(angle),0);
 const light=b.centre.clone().negate().normalize();
 const ring=b.key==='saturn',aurora=b.key==='uranus',jet=b.key==='neptune';
 const mark=V().copy(light).projectOnPlane(pole).normalize();
 if(aurora)mark.multiplyScalar(.376).addScaledVector(pole,light.dot(pole)<0?-1:1).normalize();
 if(b.key==='jupiter'){
   // Centre of the Red Spot on the atlas. Use the same longitude offset as solarSky.
   const az=(.365+.488-.5)*PI*2,lat=(.5-.614)*PI;
   mark.set(cos(az)*cos(lat),sin(lat),sin(az)*cos(lat)).applyAxisAngle(V(0,0,1),-angle)
 }
 if(jet)mark.addScaledVector(pole,-.32).normalize();
 const track=V().crossVectors(mark,pole).normalize();
 const axis=V().crossVectors(mark,track);
 const span=ring?.116:aurora?.46:jet?.83:.55;
 const gate=mark.clone().applyAxisAngle(axis,-span);
 const via=V().crossVectors(start,gate);
 if(via.lengthSq()<1e-7)via.crossVectors(start,forward);
 via.normalize();
 const arc=start.angleTo(gate);
 const lead=2.81+arc*1.81;
 const surface=aurora?.025:jet?.04:.029;
 const beacon=b.centre.clone().addScaledVector(mark,b.r*(ring?1.74:1+surface));
 const duration=ring?7.6:jet?6.3:7.15;
 const old=V(),up=V(),along=V(),tangent=V(),entry=V(),roll=V();
 let pulse=0;
 let elapsed=-lead,lane=0,drift=0,gravity=0,wind=0;
 const pass={label:routes[b.key][1],camera:routes[b.key][2],distance:0,reached:false,progress:0,bank:0,speed:0,step};
 function step(dt,input){
   const accelerate=!!input.boost||input.z>.28;
   elapsed+=dt*(accelerate?1.59:input.z<-.28?.45:1);
   const u=clamp(elapsed/duration,0,1);
   const join=smooth(1+elapsed/lead);
   // Ease from the intercept onto the pass over 1.8 seconds.
   const exit=clamp((elapsed+.9)/1.8,0,1);
   const s=clamp((elapsed<.9?exit*exit*.9:elapsed)/duration,0,1);
   const face=(s-.5)*2;
   const edge=smooth((1-abs(face))/.69);
   const gust=jet?sin(elapsed*4.7)*.44:!ring&&!aurora?sin(elapsed*7.13)*.16:0;
   pass.gust=0;pulse-=dt;
   if(abs(gust)*edge>.139&&pulse<=0){
     pass.gust=(.41+abs(gust))*(accelerate?1.08:.81);
     pulse=.62+.56*abs(sin(elapsed*3.74))
   }
   wind+=(gust*edge-wind)*(1-exp(-dt*6));
   const steer=clamp(input.x+input.lookX*.084,-1,1);
   drift+=(steer*.76+wind-lane*.51-drift)*(1-exp(-dt*3.7));
   lane=clamp(lane+dt*drift,-1,1);
   gravity+=(clamp((input.jump?1:input.crouch?-1:0)-input.lookY*.077,-1,1)-gravity)*(1-exp(-dt*2.8));
   old.copy(p);
   // Blend into the local great circle before descending.
   // Round the corner over the last part of the intercept.
   const approach=clamp(1+elapsed/lead,0,1);
   const driftAngle=s*2*span;
   entry.copy(start).applyAxisAngle(via,arc*join);
   along.copy(entry).applyAxisAngle(axis,driftAngle);
   tangent.crossVectors(axis,along).normalize();
   let radius;
   if(ring){
     const near=1.32+.84*(1-smooth(s));
     const height=(.026*(1-2*s)+gravity*.004+.0012*sin(s*12));
     radius=r0+(near-r0)*join;
     along.addScaledVector(pole,height*join).normalize();
     along.addScaledVector(tangent,lane*.058*edge).normalize()
   }else{
     radius=r0+(surface+1-r0)*edge+(.006*gravity+.0017*wind)*edge;
     along.addScaledVector(axis,lane*.041*edge).normalize()
   }
   p.copy(b.centre).addScaledVector(along,radius*b.r);
   const delta=roll.subVectors(p,old);
   pass.speed=delta.length()/dt;
   // Rate-limit pitch, heading and roll together. Approaching from the
   // opposite pole, the intercept can be nearly a complete reversal.
   up.copy(along);
   if(ring)up.lerp(pole,smooth(1+elapsed/2.21)*(1-smooth((s-.67)/.32)));
   if(pass.speed>.01){
     delta.normalize();
     if(s>.78)delta.lerp(tangent,smooth((s-.78)/.21)).normalize();
     if(abs(up.dot(delta))>.985)up.copy(lift);
     desired.setFromRotationMatrix(frame.lookAt(origin,delta,up));
     pose.slerp(desired,min(1-exp(-dt*12),dt*2.13/max(.00001,pose.angleTo(desired))));
     forward.set(0,0,-1).applyQuaternion(pose);
     lift.set(0,1,0).applyQuaternion(pose)
   }
   pass.bank=clamp(.1*sin(PI*approach)-drift*.61-wind*.16-.05,-.51,.51);
   pass.progress=u;
   pass.distance=p.distanceTo(beacon);
   if(pass.distance<b.r*(ring?.13:.074)&&edge>.92)pass.reached=true;
   return u>=1
 }
 return pass
}

// The gaps at 1.95 and 2.19 radii are open in both the flight model
// and the ray-traced annulus. Sample the swept plane, even at cruise.
export function ringCrossing(saturn,from,to){
 const t=saturn.tilt*PI/180,c=cos(t),s=sin(t),centre=saturn.centre;
 const x=from.x-centre.x,y=from.y-centre.y,z=from.z-centre.z;
 const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
 const a=x*s+y*c,b=dx*s+dy*c;
 if(!b)return false;
 const at=-a/b;
 if(at<=0||at>1)return false;
 const r=sqrt((x+dx*at)**2+(y+dy*at)**2+(z+dz*at)**2)/saturn.r;
 return r>1.22&&r<2.29&&abs(r-1.95)>.017&&abs(r-2.19)>.005
}

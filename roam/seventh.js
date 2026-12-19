import {crossing} from './rightOfWay.js';

// North is -Z. Distances increase in the direction of travel, including
// westbound cabs. The lights, walk signals and the drivers share one clock.
const {abs,min,max,sqrt,PI}=Math;
export const blocks=[
  {st:47,z:-153.36,sign:-1},
  {st:46,z:-74.39,sign:1},
  {st:45,z:5.48,sign:-1},
  {st:44,z:85.27,sign:1},
  {st:43,z:164.76,sign:-1},
  {st:42,z:246,sign:1}
];

// A shallow crown and staggered repairs under the two axles. Distance
// drives this profile, so the suspension settles at a red light.
function bed(s){
 const a=s/23.41;
 const d=23.41*(a-Math.round(a));
 return .004*Math.sin(s*.82)-.022*max(0,1-d*d*3.52)
}
function suspension(car,dt,acceleration){
 const front=bed(car.s+1.22),rear=bed(car.s-1.22);
 const pitch=.0085*acceleration+(front-rear)/2.44;
 const heave=.5*(front+rear);
 car.dive+=((pitch-car.pitch)*121-14.3*car.dive)*dt;
 car.pitch+=car.dive*dt;
 car.bounce+=((heave-car.height)*196-16*car.bounce)*dt;
 car.height+=car.bounce*dt
}
export function traffic(){
 const lights=blocks.map((b,i)=>({...b,offset:36-7*i}));
 const fleet=[],lanes=[];
 function lane(at,start,end,n,dir,light){
   const list=[],cross=!!light,route=cross?[light]:lights;
   const span=end-start;
   const dx=cross?dir:0,dz=cross?0:1;
   function put(car){
     // Offset, heading and front-wheel steer are the value, tangent and
     // curvature of the same path. Stay within ten cm of lane centre.
     const u=.293*car.s+car.id*1.44;
     const side=.095*Math.sin(u);
     car.z=(cross?at:car.s)-dx*side;car.x=(cross?car.s*dir:at)+dz*side;
     car.yaw=(cross?-dir*PI/2:PI)+.095*.293*Math.cos(u);
     car.steer=-2.44*.293*.293*side
   }
   for(let j=0;j<n;j++){
     const id=fleet.length;
     let s=start+span*(j+.28+.173*Math.sin(11.391*id))/n;
     // At load, let the avenue take the junction before cross traffic.
     if(cross&&abs(s)<19)s=s<0?-19:19;
     const cruise=8.14+(id*3%7)*.427;
     const car={id,x:0,z:0,yaw:cross?-dir*PI/2:PI,s,dx,dz,travel:s,speed:cruise,cruise,
       brake:0,pitch:0,dive:0,height:0,bounce:0,width:.994,length:2.128,cab:(j*7+id)%11<5};
     put(car);list.push(car);fleet.push(car)
   }
   lanes.push({list,put,span,end,dx,dz,route,cross})
 }
 lane(-2.862,-282,338,19,1);
 lane(.46,-271,341,22,1);
 lane(3.772,-273,355,17,1);
 for(const b of lights)lane(b.z,-182,174,7,b.sign,b);
 lane(252.7,-181,175,6,-1,lights[5]);

 function step(dt,time,walker,walking=[],feet){
   for(const b of lights){
     const t=(time+b.offset+36)%36;
     b.ns=t<17?2:t<19?1:0;
     b.ew=t<21||t>=33?0:t<31?2:1;
     b.walk=t>=21&&t<29;
     b.go=t<14;
     b.vertical=b.horizontal=false
   }
   // Keep the junction clear if a driver has yielded to a pedestrian
   // after passing the stop line, even once the signal changes.
   for(const car of fleet){
     for(const b of lights){
       const south=car.z-b.z;
       if(car.dx){
         if(car.s> -16-car.length+.001&&car.s<8.25&&abs(south)<7.4)b.horizontal=true
       }else if(south>-(b.st===42?14.9:12.16)-car.length+.001&&south<(b.st===42?11:7.7))b.vertical=true
     }
   }
   for(const {list,put,span,end,dx,dz,route,cross} of lanes)for(const car of list){
     let free=span;
     for(const b of route){
       const line=cross?-16:b.z-(b.st===42?14.9:12.16);
       const space=line-car.s-car.length;
       if(space<-.001||space>41)continue;
       const signal=cross?b.ew:b.ns;
       const canStop=space>car.speed*car.speed/9.84;
       if(!signal||signal===1&&canStop||(cross?b.vertical:b.horizontal))free=min(free,max(0,space))
     }
     for(const next of list)if(next!==car){
       let gap=next.s-car.s;
       if(gap<0)gap+=span;
       free=min(free,max(0,gap-car.length-next.length-1.373))
     }
     free=min(free,crossing(car,walker,feet,dx,dz,car.length+1.061,1.457));
     const x=walker.x-car.x,z=walker.z-car.z,lead=x*dx+z*dz;
     if(lead>0&&abs(x*dz-z*dx)<1.457)free=min(free,max(0,lead-car.length-1.061));
     for(const a of walking){
       const u=a.x-car.x,v=a.z-car.z;
       if(abs(u)>30||abs(v)>30)continue;
       const ahead=u*dx+v*dz,side=abs(u*dz-v*dx);
       if(ahead>0&&side<1.48)free=min(free,max(0,ahead-car.length-1.07))
     }
     const aim=min(car.cruise,sqrt(5.73*free));
     const step=min(1.976*dt,max(-4.931*dt,aim-car.speed));
     const previous=car.speed;
     car.speed+=step;
     const move=min(free,dt*car.speed);
     if(free<=move)car.speed=0;
     const acceleration=dt?max(-5,(car.speed-previous)/dt):0;
     car.brake+=((acceleration<-.55||car.speed<.32?1:0)-car.brake)*min(1,dt*14);
     car.s+=move;car.travel+=move;
     if(car.s>end)car.s-=span;
     suspension(car,dt,acceleration);
     put(car)
   }
 }
 return {fleet,lights,step}
}

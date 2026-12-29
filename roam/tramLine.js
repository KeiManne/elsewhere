import {crossing} from './rightOfWay.js';

const {min,max,abs,sqrt}=Math;
export const railLength=13.44,axles=[5.16,2.83,-2.83,-5.16];

// Each wheelset hits a fixed joint in the street. Front and rear trucks
// have independent dampers. A skip to the next stop bypasses the joints.
export function carriageRide(){
 let lastZ,lastSpeed;
 const front={y:0,v:0},rear={y:0,v:0};
 function spring(end,target,dt){
   end.v+=(182*(target-end.y)-11.8*end.v)*dt;
   end.y+=end.v*dt
 }
 return (car,dt)=>{
   car.strike=null;
   if(lastZ===undefined||abs(car.z-lastZ)>1||dt>.12){
     front.v=front.y=rear.v=rear.y=0
   }else if(dt>0){
     for(const axle of axles){
       const at=car.s*axle;
       if(Math.floor((lastZ+at)/railLength)===Math.floor((car.z+at)/railLength))continue;
       const speed=min(1,car.speed/10.436);
       (axle>0?front:rear).v+=.113*speed;
       if(speed>.015)car.strike=car.z+at
     }
     const load=max(-1,min(1,(car.speed-lastSpeed)/dt*.42))*.025;
     const steps=Math.ceil(dt*60);
     for(let i=0;i<steps;i++){
       spring(front,load,dt/steps);
       spring(rear,-load,dt/steps)
     }
   }
   car.heave=(front.y+rear.y)*.5;
   car.trim=(front.y-rear.y)/7.99;
   lastZ=car.z;lastSpeed=car.speed
 }
}
// Stops are measured along Swanston Street. The southbound shelter on
// Princes Bridge is set back from the northbound one.
export const stops=[
 {name:'Flinders Street',z:-134.37,back:-95.12},
 {name:'Town Hall',z:-494.65},
 {name:'Chinatown',z:-758.24}
];
export function platform(j,s){
 const stop=stops[j];
 return s>0&&stop.back?stop.back:stop.z
}
// The boards, passengers and bell follow the same car, including when a
// pedestrian has held it up or a ride has skipped ahead to the next stop.
export function arrival(car,j){
 const gap=(platform(j,car.s)-car.z)*car.s;
 if(car.at===j){
   if(car.hold>0)return car.hold<.77?'Closing':'Doors open';
   if(car.wait)return car.wait<.77?'Closing':car.open>.8?'Doors open':'Arriving';
   if(gap<40)return gap>11&&car.speed<.2?'Waiting':'Arriving'
 }
 return gap<=0&&gap> -16?'Departing':''
}
export function alongLine(p){
 for(const s of [-1,1])for(let j=s>0?1:0;j<stops.length-(s>0?0:1);j++){
   const z=platform(j,s);
   const end=j===0?z-16.08:z-7.13;
   if(abs(p.x-s*4.388)<1.528&&p.z>end&&p.z<z+7.223)return {j,s,z}
 }
}
export function departing(s){
 return {s,x:s*1.654,cruise:10.436,speed:10.436,z:s<0?233:-1085,
   wait:0,open:0,hold:0,held:false,lean:0,courtesy:0,called:false,ringing:false,palm:0,wave:0,waved:false,at:s<0?0:2}
}
export function sprintToward(car,p,feet){
 if(!feet||!(feet.speed>5.6))return false;
 if(p.y!=null&&p.y<=9)return false;
 const dx=car.x+car.s*1.27-p.x,dz=car.z-p.z,d=Math.hypot(dx,dz);
 if(d<.5||d>14.5)return false;
 const vx=feet.dx,vz=feet.dz;
 if(vx==null||vz==null)return false;
 return (dx*vx+dz*vz)/(d*feet.speed)>.35
}
// Limit braking by distance, including the pedestrian crossing. Never
// move backwards to accommodate someone who stepped out in front.
export function advance(car,dt,p,passenger,feet,reduced=false){
 const {s,x,at}=car,stop=stops[at]?platform(at,s):null;
 const gap=stop===null?Infinity:(stop-car.z)*s;
 const ahead=(p.z-car.z)*s;
 // Once the nose has entered the crossing, finish clearing it. A
 // walker waiting beside the cab cannot step through its collision hull.
 const brake=!passenger&&abs(p.x-x)<1.842&&ahead>7.96&&ahead<44;
 const approach=crossing(car,p,passenger?null:feet,0,s,10.42,1.842);
 const room=brake?min(approach,max(0,ahead-10.42)):approach;
 const speed=min(car.cruise,sqrt(2.716*max(0,gap)),sqrt(5.4*room));
 if(gap<.026){
   if(!car.wait&&!car.hold){car.wait=6.4;car.held=false}
   car.z=stop;car.speed=0;
   // Spot a runner dashing for the closing doors and hold an extra beat.
   if(!car.held&&!passenger&&!car.hold&&car.wait>.12&&car.wait<.85&&sprintToward(car,p,feet)){
     car.held=true;car.hold=2.55;car.ringing=true;car.courtesy=.24;
     if(!reduced)car.wave=max(car.wave,1.95)
   }
   if(car.hold>0){
     if(car.wait>.2)car.wait=max(.2,car.wait-dt);
     car.hold=max(0,car.hold-dt);
     if(car.hold<=0){car.wait=0;car.held=false;car.at-=s;car.ringing=true;car.called=false}
   }else{
     car.wait-=dt;
     if(car.wait<=0){car.wait=0;car.held=false;car.at-=s;car.ringing=true;car.called=false}
   }
 }else{
   car.speed+=max(-(brake||car.yielding?3.69:1.46)*dt,min(1.165*dt,speed-car.speed));
   const step=brake?min(max(0,ahead-8.848),car.speed*dt):car.speed*dt;
   if(dt)car.speed=step/dt;
   car.z+=s*step
 }
 if(ahead>9&&ahead<39&&abs(p.x-x)<28&&!car.called&&!passenger){
   car.ringing=true;car.called=true
 }
 if(s<0?car.z< -1096:car.z>288)Object.assign(car,departing(s));
 if(car.speed>1.2){car.waved=false;car.held=false}
 car.wave=max(0,car.wave-dt);
 const answer=car.wave<1.81?min(1,car.wave*4):0;
 car.palm+=(answer-car.palm)*(1-Math.exp(-dt*7.5));
 const wantLean=!reduced&&car.hold>.45?1:0;
 car.lean=(car.lean||0)+(wantLean-(car.lean||0))*(1-Math.exp(-dt*6.5));
 if(car.hold>0){
   car.open=car.hold>.77?(reduced?1:min(1,car.open+dt*2.4)):min(car.open,max(0,(car.hold-.287)*2.084))
 }else{
   car.open=car.wait?max(0,min(1,(6.4-car.wait)*1.84,(car.wait-.287)*2.084)):0
 }
}

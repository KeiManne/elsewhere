import {crossing} from './rightOfWay.js';

const {min,max,abs,sqrt}=Math;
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
   wait:0,open:0,called:false,ringing:false,palm:0,wave:0,waved:false,at:s<0?0:2}
}
// Limit braking by distance, including the pedestrian crossing. Never
// move backwards to accommodate someone who stepped out in front.
export function advance(car,dt,p,passenger,feet){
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
   if(!car.wait)car.wait=6.4;
   car.z=stop;car.speed=0;car.wait-=dt;
   if(car.wait<=0){
     car.wait=0;car.at-=s;car.ringing=true;car.called=false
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
 if(car.speed>1.2)car.waved=false;
 car.wave=max(0,car.wave-dt);
 const answer=car.wave<1.81?min(1,car.wave*4):0;
 car.palm+=(answer-car.palm)*(1-Math.exp(-dt*7.5));
 car.open=car.wait?max(0,min(1,(6.4-car.wait)*1.84,(car.wait-.287)*2.084)):0
}

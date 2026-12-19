import {footpath} from './footpath.js';

const {abs,max,min,floor,hypot,sin,cos}=Math;
const mod=(n,k)=>n-k*floor(n/k);
const clamp=t=>max(0,min(1,t));
function smooth(lo,hi,x){const a=clamp((x-lo)/(hi-lo));return a*a*(3-2*a)}

export function beach(x,z){
 return x< -8.5&&(z< -22&&z> -54||z>24)&&!(x> -22&&z>=32&&z<53)
}

// The same repaired rectangles and kerb pools are drawn on the road.
// Integer cells keep the CPU and fragment shader in step across the origin.
function patch(i,j){return mod(mod(i*73+j*31+129,211)**2+17*i+47*j,211)/211}
export const repairs=`
 float repairCell(vec2 id){
   float s=mod(dot(id,vec2(73.,31.))+129.,211.);
   return mod(s*s+17.*id.x+47.*id.y,211.)/211.;
 }
 float poolDepth(vec2 road){
   return .23+.182*sin(.81*road.y+.76*road.x)+.104*cos(1.72*road.y)+.061*sin(3.38*road.y-1.31*road.x);
 }
`;

export function sampleRoad(x,z,hit={}){
 hit.x=x;hit.z=z;hit.wet=0;hit.sand=0;hit.cover=0;hit.repair=0;
 hit.y=0;
 // Centre the tyre on the same 425 mm boards drawn by the pier.
 const north=z< -53.89&&z> -64.09;
 if(x<=(north?-7.95:-8.125)&&x> -32.69&&(north||z> -21.118&&z<23.496)){
   const plank=mod(z+(north?63.89:20.91),.425);
   hit.y=.0275-.0027*smooth(.156,.199,min(plank,.425-plank));
   return hit
 }
 if(x< -8.5){
   if(beach(x,z)){
     hit.sand=1;
     hit.y=-.017+.011*sin(x*3.78+.34*z)+.012*sin(z*2.018+x*.93)+.004*sin(z*11.3)
   }
   return hit
 }
 const lip=footpath(x,z);
 if(lip){hit.y=lip;return hit}
 const a=abs(mod(x+15,30)-15),b=abs(mod(z,40)-20);
 const curb=min(a,b),crossing=max(a,b);
 if(curb>=4.68||x< -4.68)return hit;
 const u=a<b?x:z,v=a<b?z:x;
 const disk=hypot(curb-1.22,mod(v+4.6,22)-11);
 if(disk<.48){
   hit.cover=1-smooth(.264,.41,disk);
   hit.y-=hit.cover*.019-.006*Math.exp(-((disk-.338)**2)*840)
 }
 if(crossing>4.7){
   const i=floor(u/2.28),j=floor(v/6.7);
   if(patch(i,j)>=.748){
     const dx=abs(u-2.28*(i+.5))-.34-.61*patch(i+3,j-2);
     const dz=abs(v-6.7*(j+.5))-.64-2.19*patch(i-5,j+4);
     hit.repair=(1-smooth(-.073,.087,max(dx,dz)))*smooth(4.7,5.6,crossing);
     hit.y+=hit.repair*.013
   }
   const rim=4.58-curb;
   if(rim>0&&rim<1.3&&crossing>5.8){
     const deep=.23+.182*sin(.81*v+.76*u)+.104*cos(1.72*v)+.061*sin(3.38*v-1.31*u);
     hit.wet=smooth(0,.044,rim)*(1-smooth(deep-.034,deep+.028,rim*.47))*smooth(5.8,8.6,crossing);
     hit.y-=.012*hit.wet
   }
 }
 return hit
}

// Left front, left rear, right front, right rear. The knuckles follow the
// road while the sprung chassis aims for the plane through the four patches.
export function runningGear(){
 const wheels=Array.from({length:4},()=>({x:0,z:0,y:0}));
 let first=true,oldX=0,oldZ=0;
 const state={wheels,wet:0,sand:0,cover:0,grip:1,heave:0,pitch:0,roll:0,jolt:0,bleed:0,scrub:0,probe};
 function probe(x,z,yaw,speed=0){
   if(!first&&x===oldX&&z===oldZ&&yaw===state.yaw){
     state.jolt=state.bleed=0;
     if(!speed)state.scrub=0;
     return state
   }
   const a=cos(yaw),b=sin(yaw),smooth=!first&&hypot(oldX-x,oldZ-z)<1.43;
   let height=0,wet=0,sand=0,cover=0,jolt=0,bleed=0;
   for(let i=0;i<4;i++){
     const u=i<2?-.886:.886,v=i%2?1.283:-1.283;
     const hit=wheels[i],old=hit.y;
     sampleRoad(x+a*u+b*v,z-b*u+a*v,hit);
     height+=hit.y;sand+=hit.sand;wet+=hit.wet;cover+=hit.cover;
     const delta=hit.y-old;
     if(abs(delta)>abs(jolt)){jolt=delta;bleed=i<2?delta:-delta}
   }
   const [lf,lr,rf,rr]=wheels;
   state.heave=height/4;
   state.pitch=(lf.y+rf.y-lr.y-rr.y)/5.132;
   state.roll=(rf.y+rr.y-lf.y-lr.y)/3.544;
   state.wet=wet/4;state.sand=sand/4;state.cover=cover/4;
   state.grip=1-.33*state.sand-.31*state.wet-.028*cover;
   state.jolt=smooth?jolt:0;state.bleed=smooth?bleed:0;
   oldX=x;oldZ=z;state.yaw=yaw;first=false;
   return state
 }
 return state
}

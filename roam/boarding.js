import {platform,stops} from './tramLine.js';

const {abs,sin,cos,hypot,min,max,atan2,PI}=Math;
function ease(t){
 const u=max(0,min(1,t));
 return u*u*(3-2*u)
}
// Round the first and last footfall, keeping a level walking speed between.
function walk(t){
 const u=max(0,min(1,t));
 return (u<.18?u*u/.36:u>.82?.82-(1-u)*(1-u)/.36:u-.09)/.82
}
export function stepHeight(x){
 // The footboard is halfway up to the lowered section inside the saloon.
 return 10.706+.246*ease((3.444-abs(x))/.33)+.273*ease((3.095-abs(x))/.32)
}

// One standing passenger trades places with one regular at each stop.
// The near half of the door stays clear for the player's boarding path.
// Use the driver's dwell time so an express cut can't strand either walker.
export function boarding(car,rider,queue){
 const s=car.s;
 let exchange=-1;
 function place(n,x,z,yaw,hold,dt){
   if(n.down||n.retreat)return;
   const px=x*s;
   const dist=hypot(px-n.originX,z-n.originZ);
   const reset=dist>1||!n.transfer;
   n.transfer=true;
   n.speed=reset||hold||!dt||dist<1e-6?0:min(2.1,dist/dt);
   n.x=n.originX=px;n.z=n.originZ=z;n.y=stepHeight(px);
   n.grip=hold;n.rail=hold?car.handle:null;
   if(hold)car.holding=hold;
   n.deck=hold*((car.heave||0)+s*(z-car.z)*(car.trim||0));
   n.sway=hold*(car.swayZ||0);n.lift=hold*(car.swayY||0);
   n.yaw=reset?yaw:n.yaw+atan2(sin(yaw-n.yaw),cos(yaw-n.yaw))*min(1,10*dt)
 }
 return dt=>{
   car.holding=0;
   const j=car.wait?car.at:-1;
   if(exchange!==j){
     if(exchange>=0)[queue[exchange],rider]=[rider,queue[exchange]];
     exchange=j
   }
   for(let i=0;i<stops.length;i++)if(i!==j)
     place(queue[i],4.112,platform(i,s)+3.93*s,s*PI*.5,0,dt);
   const aboard=car.z+1.226*s;
   if(j<0){place(rider,.90,aboard,-s*PI*.5,1,dt);return}
   const t=6.4-car.wait;
   const out=walk((t-.45)/2.56),away=walk((t-2.77)/2.11);
   place(rider,.90+3.753*out-.541*away,aboard+s*2.704*away,
     s*PI*(-.5-.51*ease((t-2.62)/.46)-.49*ease((t-4.61)/.61)),1-ease(t/.4),dt);
   const forward=walk((t-1.33)/1.98),inside=walk((t-3.05)/2.27);
   place(queue[j],4.112-.404*forward-2.808*inside,aboard+s*2.704*(1-forward),
     s*PI*(.5-.46*ease((t-1.07)/.68)+.46*ease((t-2.96)/.5)-ease((t-4.99)/.65)),
     ease((t-5.56)/.64),dt)
 }
}

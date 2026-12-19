const {abs,min,max}=Math;

// A driver eases off when the walker and the front axle are headed for
// the same patch of road. Following the pavement or passing behind the
// car leaves its signal, spacing and hard collision checks in charge.
export function crossing(car,p,feet,fx,fz,margin,width){
 car.yielding=car.urgent=false;
 const speed=car.speed??car.pace;
 if(!feet||speed<1.1)return Infinity;
 const x=p.x-car.x,z=p.z-car.z,d=x*fx+z*fz;
 if(d<=margin-.75||d>margin+30)return Infinity;
 const lateral=x*fz-z*fx,across=feet.dx*fz-feet.dz*fx;
 const advance=feet.dx*fx+feet.dz*fz,closing=speed-advance;
 if(closing<.9)return Infinity;
 const t=max(0,(d-margin)/closing);
 if(t>1.62||abs(lateral+across*t)>width)return Infinity;
 // The pedestrian is already in the lane or travelling into it.
 // Leave the last metre to the existing stop line at the bumper.
 if(abs(lateral)>width&&lateral*across>=0)return Infinity;
 car.yielding=true;
 car.urgent=speed>4.4&&t<.88&&closing>4;
 return max(0,d-margin+min(0,advance*t))
}

// One driver warns the player. Let the sound come from the correct lane
// and keep the rest of the queue quiet, even when two lanes have to stop.
export function warnings(api){
 let until=-1;
 return (fleet,p,yaw,now)=>{
   if(now<until||!api.audible)return;
   let nearest=16,pan=0;
   for(const car of fleet)if(car.urgent){
     const dx=car.x-p.x,dz=car.z-p.z,r=Math.hypot(dx,dz);
     if(r>=nearest)continue;
     nearest=r;pan=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/max(2,r)
   }
   if(nearest<16){
     api.foley('horn',.68/(1+.074*nearest),pan);until=now+5
   }
 }
}

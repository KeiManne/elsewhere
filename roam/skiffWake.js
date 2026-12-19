const {abs,exp,hypot,max,min}=Math;

// Distance to the swept path, in metres. People can see the rider coming.
// Cloth only moves once the pressure front has actually reached the stand.
export function wash(x,z,vx,vz,anticipate=false){
 const speed=hypot(vx,vz);
 if(speed<5)return 0;
 const along=(x*vx+z*vz)/speed;
 const reach=anticipate?speed*.35:1.1;
 if(along>reach+1||along< -12)return 0;
 const across=abs(x*vz-z*vx)/speed;
 const side=max(0,across-1.1)/(anticipate?3.7:5.7);
 const fore=max(0,along+.25)/(reach+1.25),aft=max(0,-along-2)/10;
 return min(1,(speed-5)/17)*max(0,1-side*side)*max(0,1-fore*fore-aft*aft)
}

// Gusts displace the loose hem. After the skiff stops the cloth still has
// momentum. Solve the damped spring exactly, including on a slow frame.
export function flutter(cloth,dt,target){
 const x=(cloth.lift||0)-target,v=cloth.speed||0;
 const c=Math.cos(dt*12),s=Math.sin(dt*12),fade=exp(-5*dt);
 cloth.lift=target+fade*(x*c+(v+5*x)*s/12);
 cloth.speed=fade*(v*c-(169*x+5*v)*s/12);
 return cloth.lift
}

const {cos,sin,hypot,exp,min,max,abs}=Math;

// Use relative travel to pick a side before the player arrives. Facing
// the phone, the skyline or the other way should not change clearance.
export function makeRoom(n,p,feet,dt,street){
 const x=n.x-p.x,z=n.z-p.z;
 const vx=feet.dx+sin(n.yaw)*n.speed,vz=feet.dz+cos(n.yaw)*n.speed;
 const v=hypot(vx,vz);
 const range=n.canopy?.958:.842;
 let a=0,b=0;
 if(v>.023){
   const across=(vx*z-vz*x)/v,ahead=(vx*x+vz*z)/v;
   const eta=ahead/max(v,1.72);
   if(abs(across)<range&&eta<.787&&ahead> -.32){
     const side=(vx*n.spaceZ-vz*n.spaceX)/v;
     const weight=max(0,min(1,(.787-eta)*1.94));
     const sign=abs(side)>.045?Math.sign(side):abs(across)<.017?1:Math.sign(across);
     let shift=sign*range-across;
     if(street.blocked(n.x-vz*shift/v,n.z+vx*shift/v))shift=-sign*range-across;
     a=-vz*shift/v*weight;b=vx*shift/v*weight
   }
 }
 const prevX=n.spaceX,prevZ=n.spaceZ;
 const f=min(1-exp(-(a||b?9.44:3.41)*dt),2.95*dt/max(.001,hypot(a-prevX,b-prevZ)));
 let dx=prevX+f*(a-prevX),dz=prevZ+f*(b-prevZ);
 // A sudden turn, stop or start can put a person inside shoulder range.
 // Keep their feet out of the player's last step even at a standstill.
 const cx=x+dx-feet.dx*dt,cz=z+dz-feet.dz*dt,d=hypot(cx,cz);
 if(d<.677&&d>0){dx+=cx*(.677/d-1);dz+=cz*(.677/d-1)}
 if(street.blocked(n.x+dx,n.z+dz)){
   if(!street.blocked(n.x+dx,n.z))dz=0;
   else if(!street.blocked(n.x,n.z+dz))dx=0;
   else dx=dz=0
 }
 n.spaceX=abs(dx)<.00036?0:dx;n.spaceZ=abs(dz)<.00036?0:dz;
 n.x+=n.spaceX;n.z+=n.spaceZ;
 const rate=dt?1/dt:0,mx=(dx-prevX)*rate,mz=(dz-prevZ)*rate;
 const lateral=mx*cos(n.yaw)-mz*sin(n.yaw),forward=n.speed-mx*sin(n.yaw)-mz*cos(n.yaw);
 const speed=hypot(lateral,forward);
 n.sideStep=speed>.09?lateral/speed:0;
 n.stride=speed>.09?forward/speed:1;
 return min(2.16,speed)
}

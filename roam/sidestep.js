const {cos,sin,hypot,exp,min,max,abs}=Math;
const unit=x=>max(0,min(1,x));

// Anticipate an encounter from the actual travel vector. Looking around
// while standing still cannot startle anybody. A person keeps watching
// briefly after the player passes, then turns back to their own business.
export function notice(n,p,feet,dt){
 const dx=n.x-p.x,dz=n.z-p.z,r=hypot(dx,dz);
 const forward=dx*sin(n.yaw)+dz*cos(n.yaw),side=dx*cos(n.yaw)-dz*sin(n.yaw);
 const speed=hypot(feet.dx,feet.dz);
 const closing=(dx*feet.dx+dz*feet.dz)/max(.01,speed);
 const miss=abs(dx*feet.dz-dz*feet.dx)/max(.01,speed);
 const risk=closing>0?unit((speed-2.2)/4.8)*unit((1.68-miss)*1.35)*unit((.69-closing/max(1,speed))/.39):0;
 const noise=feet.fall||feet.land>.38?unit((4.6-r)*.41):0;
 const threat=max(risk,noise);
 n.surprise=max(threat,(n.surprise||0)*exp(-dt*2.45));
 const alert=n.surprise,old=n.brace||0;
 n.brace=old+(alert-old)*(1-exp(-dt*(alert>old?12:4.67)));
 const seen=unit((4.1-r)*.53)*unit(forward+.36);
 const focus=max(alert,seen*(n.phone?.31:.75));
 const weight=n.attention||0;
 n.attention=weight+(focus-weight)*(1-exp(-dt*(focus>weight?9:3.56)));
 const turn=Math.atan2(side,forward);
 // Latch the side once someone is behind the shoulder.
 const aim=forward<0&&abs(side)<.25?Math.sign(n.glance||turn||1)*1.36:max(-1.36,min(1.36,turn));
 n.glance=(n.glance||0)+(aim-(n.glance||0))*(1-exp(-12*dt));
 if(n.attention<.001&&n.brace<.001)n.attention=n.brace=n.glance=n.surprise=0
}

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
 if(d<.677){
   if(d>1e-6){dx+=cx*(.677/d-1);dz+=cz*(.677/d-1)}
   else{dx+=.677*cos(n.yaw);dz-=.677*sin(n.yaw)}
 }
 if(street.blocked(n.x+dx,n.z+dz)){
   if(dx&&!street.blocked(n.x+dx,n.z))dz=0;
   else if(dz&&!street.blocked(n.x,n.z+dz))dx=0;
   else if(!street.blocked(n.x-dx,n.z-dz)){dx=-dx;dz=-dz}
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

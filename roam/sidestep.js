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
 // Someone watching a screen only breaks eye contact when the
 // player passes their row. Follow the player's height on the stairs.
 let focus=seen*(n.phone?.31:.75);
 if(n.step){
   focus*=unit((2.54-r)*.97)*(.59+.41*sin(n.key*5.75)**2);
   const lift=p.y+1.62-n.y-(n.seat?1:1.62)*n.scale.y;
   const angle=max(-.59,min(.59,Math.atan2(lift,r)));
   n.tilt=(n.tilt||0)+(angle-(n.tilt||0))*(1-exp(-9*dt))
 }
 focus=max(alert,focus);
 const weight=n.attention||0;
 n.attention=weight+(focus-weight)*(1-exp(-dt*(focus>weight?9:3.56)));
 const turn=Math.atan2(side,forward);
 // Latch the side once someone is behind the shoulder.
 const aim=forward<0&&abs(side)<.25?Math.sign(n.glance||turn||1)*1.36:max(-1.36,min(1.36,turn));
 n.glance=(n.glance||0)+(aim-(n.glance||0))*(1-exp(-12*dt));
 if(n.attention<.001&&n.brace<.001)n.attention=n.brace=n.glance=n.surprise=0
}

// Compare the paths before either walker dodges. Otherwise two people
// see each other's correction and alternately jump left and right.
function pass(n,others,street,dt){
 const u=sin(n.yaw),v=cos(n.yaw);
 let left=0,right=0;
 for(const m of others){
   if(n===m||m.down||m.car||m.guest?.hide||abs(n.y-m.y)>.73)continue;
   const dx=m.x-(m.spaceX||0)-n.x,dz=m.z-(m.spaceZ||0)-n.z;
   if(abs(dx)>4||abs(dz)>4)continue;
   const ahead=-u*dx-v*dz;
   if(ahead<-.98)continue;
   const angle=m.yaw-n.yaw,speed=m.speed||0;
   const closing=n.speed-speed*cos(angle);
   const parallel=speed>.42&&cos(angle)>.93;
   if(parallel?closing<-.015||abs(closing)<=.015&&m.key>n.key:closing<.08)continue;
   const t=max(0,ahead-(parallel?.769:0))/max(.05,closing);
   if(t>1.54)continue;
   const side=dx*v-dz*u-speed*sin(angle)*t;
   const width=n.canopy||m.canopy?1.056:.805;
   if(abs(side)>=width)continue;
   const share=speed>.39&&(m.length||m.path)&&cos(angle)<-.72?.56:1;
   const weight=unit((1.54-t)*1.32)*unit((.98+ahead)*2.39)*unit(n.speed*3)*share;
   // Pass an entire conversation on the same side. Choosing only the
   // closest person steers the walker back across the second person.
   left=min(left,(side-width)*weight);
   right=max(right,(side+width)*weight)
 }
 const offset=n.spaceX*v-n.spaceZ*u;
 const favoursRight=right+.013<=-left+.12+.56*offset;
 const first=favoursRight?right:left,second=favoursRight?left:right;
 let move=0;
 if(first){
   if(!street.blocked(n.x+v*first,n.z-u*first))move=first;
   else if(!street.blocked(n.x+v*second,n.z-u*second))move=second
 }
 const gaze=max(-.39,min(.39,move*.557));
 n.passing=(n.passing||0)+(gaze-(n.passing||0))*(1-exp(-7.2*dt));
 return move
}

// Use relative travel to pick a side before the player arrives. Facing
// the phone, the skyline or the other way should not change clearance.
export function makeRoom(n,p,feet,dt,street,others){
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
 if(others&&(n.path||n.length)){
   const offset=pass(n,others,street,dt);
   if(offset&&!(a||b)){a=offset*cos(n.yaw);b=-offset*sin(n.yaw)}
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
 // Recheck at shoe level. A third body can close the space that was
 // available when two people first chose their sides.
 if(others&&(n.length||n.path)){
   for(const m of others){
     if(m===n||m.car||m.down||m.guest?.hide||abs(m.y-n.y)>.67)continue;
     const a=n.x+dx-m.x,b=n.z+dz-m.z;
     if(abs(a)>.636||abs(b)>.636)continue;
     const dist=hypot(a,b);
     if(dist<.633&&dist>.0001){
       const free=min(.633-dist,dt*6.24)/dist;
       const u=dx+a*free,w=dz+b*free;
       if((x+u)**2+(z+w)**2>.677**2&&!street.blocked(n.x+u,n.z+w)){dx=u;dz=w}
     }
   }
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

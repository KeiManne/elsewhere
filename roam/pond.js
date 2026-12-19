const {sin,cos,min,max,abs,hypot,atan2,exp,sqrt,floor}=Math;

// The same four rings that refract the water lift the lily pads. A low
// camera can duck under a flower without pushing it into the river.
export function padDepth(x,z,p,rings,level){
 const d=hypot(p.x-x,p.z-z,max(0,p.y-level,level-p.y-1.68));
 const near=max(0,1-d/.79);
 let dip=near*near*(3-2*near)*.24;
 for(const ring of rings){
   const age=ring.z;
   if(age>=1.4)continue;
   const r=hypot(x-ring.x,z-ring.y)-sqrt(age)*1.24;
   dip+=(1-age/1.4)*(.043*max(0,1-abs(r+.21)*6)-.071*max(0,1-abs(r)*6))
 }
 return min(.28,max(-.082,dip))
}

// Follow the channel in either direction. Turn inside the last wet cell
// instead of disappearing into a dam and emerging on its other side.
export function shoal(river,get,liquid,level){
 const swimmers=Array.from({length:18},(_,i)=>({i,under:i>=14,a:i*3.79,way:1,tail:i,burst:0,dive:0,tilt:0}));
 function path(f,a){
   const x=(f.under?.5:[-8,7,-22][f.i%3])+(f.under?3.93:3.21)*cos(a);
   const z=f.under?6.91+.41*sin(a):river(x)+.66*sin(a*2+f.i);
   const height=f.under?3:5;
   // The swept box contains the tail at full deflection, through a U-turn too.
   for(let ix=floor(x-.42);ix<=floor(x+.42);ix++)
     for(let iz=floor(z-.42);iz<=floor(z+.42);iz++)
       if(!liquid(ix,iz)||get(ix,height,iz))return false;
   f.x=x;f.z=z;f.a=a;
   return true
 }
 function swim(f,dt,t,p,rings,revision){
   if(revision!==f.revision||f.valid===undefined){
     f.revision=revision;f.valid=path(f,f.a);
     // Only move an existing fish if the player built over it or drained its pool.
     for(let j=1;!f.valid&&j<=64;j++)f.valid=path(f,f.a+(j%2?1:-1)*Math.ceil(j/2)*Math.PI/32)
   }
   if(!f.valid)return;
   const {x,z,i}=f;
   const rate=.37+i%3*.044;
   f.burst*=exp(-dt*2.25);
   if(dt>0){
     const near=hypot(x-p.x,z-p.z);
     if(p.y<level-.1&&near<1.37)f.burst=max(f.burst,.71*(1-near/1.37));
     for(const r of rings){
       if(r.z>.56)continue;
       const d=hypot(x-r.x,z-r.y);
       if(d<3&&r.z>=d*.16&&r.z<d*.16+.085)f.burst=max(f.burst,(1-d/3)*(f.under?.68:1))
     }
   }
   const speed=rate*(1+2.86*f.burst);
   if(f.wait>0)f.wait-=dt;
   else if(!path(f,f.a+dt*speed*f.way)){
     f.way*=-1;f.wait=.26
   }
   const dx=-(f.under?3.93:3.21)*sin(f.a);
   const dz=f.under?.41*cos(f.a):1.32*cos(f.a*2+i)+dx*(river(f.x+.05)-river(f.x-.05))*10;
   const angle=atan2(dx*f.way,dz*f.way);
   f.heading??=angle;
   const turn=angle-f.heading;
   f.heading+=atan2(sin(turn),cos(turn))*(1-exp(-11*dt));
   f.tilt+=(-.37*sin(turn)-f.tilt)*(1-exp(-7*dt));
   f.tail+=dt*(5.8+11*f.burst);
   f.dive+=(f.burst-f.dive)*(1-exp(-16*dt));
   const y=f.under?3.67:level-.318-.054*(i%3);
   f.y=max((f.under?3:5)+.164,y+.078*sin(t*1.7+i)-.25*f.dive)
 }
 return (dt,t,p,rings,revision)=>{
   for(const f of swimmers)swim(f,dt,t,p,rings,revision);
   return swimmers
 }
}

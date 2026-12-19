// Contact in metres along (s) and across (x) the course. The tyre envelope
// is a rounded rectangle, so clipping a rear corner can turn into a pass.
const {min,max,abs,hypot,sign,round}=Math;

// Cross section shared by the tyre mesh and the point where it meets
// the road. Each pair measures radius and distance along the axle.
export const treadProfile=[[.49,-.592],[.718,-.658],[.838,-.642],[.931,-.551],[.981,-.435],
 [.997,-.274],[.996,-.234],[.958,-.222],[.958,-.187],[1,-.179],[1,.179],[.958,.187],[.958,.222],
 [.996,.234],[.997,.274],[.981,.435],[.931,.551],[.838,.642],[.718,.658],[.49,.592]];
export const bikeRadius=.56,bikeAxle=1.13,bikeHalfWidth=.171;
export const kartAxle=.932,kartTrack=1.012;

// Height above the running surface under a tyre. Let the rounded shoulder
// start climbing the painted kerb before the hub reaches its edge.
export function tyreHeight(s,x,length,pads){
 const d=s-length*round(s/length);
 let h=.072*min(1,max(0,(abs(x)-6.87)/.28));
 if(abs(d-.255)<.76)h=max(h,.036*min(1,(.76-abs(d-.255))*4));
 const at=s-length*Math.floor(s/length);
 for(const pad of pads){
   const z=at-pad.s,side=abs(x-pad.x);
   if(abs(z)>3.55||side>2.36)continue;
   const base=min(1,(3.55-abs(z))/.46,(2.36-side)/.42);
   // The three raised chevrons run at 0.49 radians to the transverse slats.
   const dz=z-1.94*round(z/1.94),dx=side-.87;
   const gap=abs(.471*dx+.882*dz),end=abs(.882*dx-.471*dz);
   const paint=min(1,max(0,(.49-gap)/.36),max(0,(1.19-end)/.36));
   h=max(h,base*(.058+.054*paint))
 }
 return h
}

// Tyres follow the actual plates. The sprung body follows the best-fitting
// plane through their four contacts with a short, critically damped lag.
export function footprints(){
 return {h:[0,0,0,0],rise:0,pitch:0,roll:0,vy:0,vx:0,vz:0}
}
function settle(r,k,v,target,dt){
 const delta=r[k]-target;
 if(!delta&&!r[v])return;
 const f=Math.exp(-31*dt),q=r[v]+31*delta;
 r[k]=target+(delta+q*dt)*f;
 r[v]=(r[v]-31*dt*q)*f;
 if(abs(r[k]-target)+abs(r[v])<.00001){r[k]=target;r[v]=0}
}
export function roadTravel(r,bike,s,x,yaw,scale,lift,dt,length,pads){
 const span=bike?bikeAxle:kartAxle,track=bike?0:kartTrack;
 const {h}=r,c=Math.cos(yaw)*scale,a=Math.sin(yaw)*scale;
 if(lift>.001){
   h.fill(0);r.rise=r.roll=r.pitch=r.vx=r.vy=r.vz=0;
   return
 }
 for(let j=0;j<4;j++){
   const side=(j%2?1:-1)*track,z=j<2?-span:span;
   h[j]=bike&&j%2?h[j-1]:tyreHeight(s+a*side-c*z,x+c*side+a*z,length,pads)
 }
 const front=(h[0]+h[1])*.5,rear=(h[2]+h[3])*.5;
 settle(r,'rise','vy',(front+rear)*.5,dt);
 settle(r,'pitch','vx',(front-rear)/(2*span*scale),dt);
 settle(r,'roll','vz',bike?0:(h[1]+h[3]-h[0]-h[2])/(4*track*scale),dt)
}

// Pivot a wheelie about the rear hub. Keep the lowest point of the
// round shoulder on the bank as the rider leans into the turn.
export function seatBike(offset,roll,pitch){
 const s=Math.sin(roll),c=Math.cos(roll),p=Math.sin(pitch),q=Math.cos(pitch);
 let edge=0;
 for(const [r,x] of treadProfile)edge=max(edge,c*bikeRadius*r+s*bikeHalfWidth*x/.657);
 const pivot=bikeAxle*p+bikeRadius*(1-q);
 offset.set(-s*pivot,c*pivot+edge-c*bikeRadius,bikeAxle*(1-q)-bikeRadius*p);
 return 2*bikeAxle*p*c
}

// The rail only reflects the outward speed. A glancing scrape costs less
// than turning into the wall, and sustained contact can't keep kicking back.
export function railContact(r,protectedDriver,first){
 if(abs(r.x)<=6.12)return null;
 const side=sign(r.x),outward=max(0,side*r.vx);
 const severity=min(1,outward/12.5),tangent=r.speed;
 r.x=side*6.055;
 r.vx-=side*outward*(1+(first?.49:.07));
 if(!protectedDriver){
   if(first)r.speed*=1-(r.bike?.34:.248)*severity;
   else r.speed=max(0,r.speed-outward*(r.bike?.46:.35))
 }
 return {material:'metal',speed:outward,tangent,side,severity}
}

export function separateField(field,length,protectedDriver){
 let strongest=0;
 // Multiple sweeps let the impulse pass through a close pack at the rail.
 for(let pass=0;pass<6;pass++){
   let touching=false;
   for(let i=0;i<field.length-1;i++){
     const a=field[i];
     for(let j=i+1;j<field.length;j++){
       const b=field[j];
       let ds=b.s-a.s;ds-=length*round(ds/length);
       if(abs(ds)>3.62||abs(b.lift-a.lift)>1.44)continue;
       const dx=b.x-a.x,w=a.width+b.width,l=a.half+b.half;
       const sx=w-abs(dx),ss=l-abs(ds);
       if(sx<=0||ss<=0)continue;
       const radius=min(.68,w*.43),cx=max(0,radius-sx),cs=max(0,radius-ss);
       const corner=hypot(cx,cs);
       if(corner>=radius)continue;
       let nx=0,ns=0,depth;
       if(corner>.001){
         nx=sign(dx)*cx/corner;ns=sign(ds)*cs/corner;depth=radius-corner
       }else if(sx<ss){
         nx=sign(dx)||1;depth=sx
       }else{
         ns=sign(ds)||1;depth=ss
       }
       touching=true;
       const shield=protectedDriver&&i===0;
       const ma=shield?.085:a.inverse,mb=b.inverse;
       const share=ma/(ma+mb);
       const correction=depth+.002;
       // A wall cannot absorb a positional correction. Pass the unused
       // distance to the other driver so nobody is pushed through it.
       const oldA=a.x,oldB=b.x;
       a.x=max(-a.limit,min(a.limit,a.x-nx*correction*share));
       b.x=max(-b.limit,min(b.limit,b.x+nx*correction+(a.x-oldA)));
       a.x=max(-a.limit,min(a.limit,oldA-nx*correction+(b.x-oldB)));
       a.s-=ns*correction*share;b.s+=ns*correction*(1-share);
       const closing=(a.vx-b.vx)*nx+(a.speed-b.speed)*ns;
       if(closing<=0)continue;
       // A car pinned against a rail cannot take an outward impulse.
       // Recompute the effective mass along the collision normal so the
       // passing bike glances off instead of pushing both cars into the wall.
       const wallA=-nx*a.x>0&&abs(a.x)>=a.limit-.001;
       const wallB=nx*b.x>0&&abs(b.x)>=b.limit-.001;
       const mass=ma*(wallA?ns*ns:1)+mb*(wallB?ns*ns:1);
       if(mass<.001)continue;
       const force=closing*(1.09+.24*abs(nx))/mass;
       a.speed=max(0,a.speed-ns*force*ma);
       b.speed=max(0,b.speed+ns*force*mb);
       if(!wallA)a.vx-=nx*force*ma;
       if(!wallB)b.vx+=nx*force*mb;
       if(shield)b.slow=max(b.slow,.82);
       const kick=min(1,closing*.114);
       if(kick>=a.hit)a.twist=nx*kick;
       if(kick>=b.hit)b.twist=-nx*kick;
       a.hit=max(a.hit,kick);b.hit=max(b.hit,kick);
       if(!i)strongest=max(strongest,kick)
     }
   }
   if(!touching)break
 }
 return strongest
}

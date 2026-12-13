// Metres, seconds, positive speed along local -Z. Retain the slide between
// steps so turning into the same wall doesn't project the speed twice.
const {sin,cos,abs,hypot,min,max,sign,exp}=Math;
const rubbing=new WeakMap();
export function resetContact(road){rubbing.delete(road)}

// Scenery exposes a point test. Fit a tangent either side of the blocked
// sample, including on the sloping sides of Lucky's and the shore.
function wallNormal(blocked,x,z,dx,dz){
 const r=.02;
 let nx=Number(blocked(x-r,z))-Number(blocked(x+r,z));
 let nz=Number(blocked(x,z-r))-Number(blocked(x,z+r));
 if(!nx&&!nz){nx=-dx;nz=-dz}
 const length=hypot(nx,nz)||1;nx/=length;nz/=length;
 function edge(offset){
   const px=x-offset*nz,pz=z+offset*nx;
   let low=-r,high=r;
   for(let i=0;i<10;i++){
     const m=(low+high)*.5;
     if(blocked(px+m*nx,pz+m*nz))low=m;else high=m
   }
   return high
 }
 const slope=(edge(.01)-edge(-.01))/.02,k=1/hypot(1,slope);
 return [(nx+slope*nz)*k,(nz-slope*nx)*k]
}

// The least-overlapping of the four separating axes gives the normal.
// For a corner on a flat face the contact point is the corner. Parallel
// faces share the midpoint of their overlap.
function carNormal(hit,x,z,car,a){
 const b=hit.other,p=b.root?.position||b,yaw=b.root?.rotation.y??b.yaw;
 const dx=x-p.x,dz=z-p.z,du=abs(cos(a-yaw)),dv=abs(sin(a-yaw));
 let depth=Infinity,nx=0,nz=0;
 function axis(u,v,span){
   const d=dx*u+dz*v,amount=span-abs(d);
   if(amount<depth){depth=amount;nx=u*sign(d);nz=v*sign(d)}
 }
 axis(cos(a),-sin(a),car.width+b.width*du+b.length*dv);
 axis(sin(a),cos(a),car.length+b.length*du+b.width*dv);
 axis(cos(yaw),-sin(yaw),b.width+car.width*du+car.length*dv);
 axis(sin(yaw),cos(yaw),b.length+car.length*du+car.width*dv);
 function face(q,r,angle,box,side){
   const c=cos(angle),s=sin(angle);
   const u=c*nx-s*nz,v=s*nx+c*nz;
   const w=abs(u)<1e-6?0:side*sign(u)*box.width;
   const l=abs(v)<1e-6?0:side*sign(v)*box.length;
   const t=(r-s*w+c*l)*nx-(q+c*w+s*l)*nz;
   const span=w===0?box.width:l===0?box.length:0;
   return [t-span,t+span]
 }
 const [u,v]=face(x,z,a,car,-1),[h,k]=face(p.x,p.z,yaw,b,1);
 const t=(max(u,h)+min(v,k))*.5;
 const d=nx*x+nz*z-abs(nx*cos(a)-nz*sin(a))*car.width-abs(nx*sin(a)+nz*cos(a))*car.length;
 hit.x=d*nx-t*nz;hit.z=d*nz+t*nx;
 return [nx,nz]
}

// Stop just short of the surface. Locate its normal at the first blocked
// sample, rather than at the end of a step that can span a narrow corner.
function sweep(road,p,car,angle,dx,dz){
 let near=0,far=1;
 for(let n=0;n<8;n++){
   const mid=(near+far)*.5;
   if(road.safe(p.x+dx*mid,p.z+dz*mid,car,angle))near=mid;else far=mid
 }
 const x=p.x+dx*far,z=p.z+dz*far;
 p.x+=dx*near;p.z+=dz*near;
 const touch=road.contact(x,z,car,angle),other=touch.other;
 const [nx,nz]=other?carNormal(touch,x,z,car,angle):wallNormal(road.blocked,touch.probeX,touch.probeZ,dx,dz);
 touch.nx=nx;touch.nz=nz;touch.near=near;
 return touch
}

function strike(touch,p,car,angle,vx,vz){
 const {x,z,nx,nz,other,material}=touch,rx=x-p.x,rz=z-p.z;
 const traffic=other?.pace?other.pace*(-sin(other.yaw)*nx-cos(other.yaw)*nz):0;
 const speed=max(0,traffic-vx*nx-vz*nz);
 const side=max(-1,min(1,(rx*cos(angle)-rz*sin(angle))/car.width));
 const twist=max(-1,min(1,(rz*nx-rx*nz)/car.length));
 return {x,z,nx,nz,speed,side,twist,material,other,tangent:abs(vz*nx-vx*nz)}
}

export function driveContact(road,p,car,heading,yawStep,slide,velocity,dt){
 let angle=heading,hit=null,wall=false;
 if(dt<=0)return {angle,velocity,wall,hit};
 const bearing=heading+yawStep*.5+slide,ux=-sin(bearing),uz=-cos(bearing);
 const steps=1+Math.floor((abs(velocity)*dt+2.5*abs(yawStep))/.135);
 const h=dt/steps,da=yawStep/steps;
 let state=rubbing.get(road);
 if(state?.car!==car)state=null;
 for(let i=0;i<steps;i++){
   const dx=ux*velocity*h,dz=uz*velocity*h;
   if(road.safe(p.x+dx,p.z+dz,car,angle+da)){
     p.x+=dx;p.z+=dz;angle+=da;
     if(state&&(state.clear+=h)>.07)state=null;
     continue
   }
   wall=true;
   // A car pinned between two faces can reverse or steer out. Do not
   // alternate impacts as the nearest of the two faces changes by a mm.
   if(state?.corner){
     const b=state.corner;
     if(dx*state.nx+dz*state.nz<0&&dx*b.nx+dz*b.nz<0&&
        !road.safe(p.x-.005*state.nx,p.z-.005*state.nz,car,angle)&&
        !road.safe(p.x-.005*b.nx,p.z-.005*b.nz,car,angle)){
       velocity=0;break
     }
     state.corner=null
   }
   // A corner can block steering even when translation is clear.
   if(da&&road.safe(p.x+dx,p.z+dz,car,angle)){p.x+=dx;p.z+=dz;continue}
   if(da&&road.safe(p.x,p.z,car,angle+da))angle+=da;
   const touch=sweep(road,p,car,angle,dx,dz),{nx,nz,other,near}=touch;
   const tangent=uz*nx-ux*nz;
   const into=max(0,-sign(velocity)*(ux*nx+uz*nz));
   const continuing=state&&state.other===other&&nx*state.nx+nz*state.nz>.97;
   if(!continuing){
     const impact=strike(touch,p,car,angle,ux*velocity,uz*velocity);
     if(!hit||impact.speed>hit.speed)hit=impact;
     const {speed,twist}=impact;
     state={car,other,nx,nz,clear:0};
     // Resolve once. A rear-end impact with a moving car retains its pace.
     velocity=sign(velocity)*hypot(velocity*tangent,max(0,abs(velocity)*into-speed));
     const turn=twist*min(.085,speed*.005);
     if(turn&&road.safe(p.x,p.z,car,angle+turn))angle+=turn
   }else{
     state.clear=0;
     // A held throttle creates normal pressure, not a fresh impact. Only
     // re-apply the portion that can propel a car already sliding sideways.
     const gain=max(0,abs(velocity)-state.speed);
     velocity-=sign(velocity)*gain*into
   }
   if(abs(tangent)<.01&&!other?.pace)velocity=0;
   velocity*=exp(-h*(.04+.86*into*into));
   state.speed=abs(velocity);
   const along=sign(tangent)*velocity*h*(1-near);
   const tx=p.x-nz*along,tz=p.z+nx*along;
   if(road.safe(tx,tz,car,angle)){p.x=tx;p.z=tz}
   else if(road.safe(tx+nx*.001,tz+nz*.001,car,angle)){p.x=tx+nx*.001;p.z=tz+nz*.001}
   else{
     // A car sliding on a wall can still hit a second car or a cross street.
     // Its closing speed there comes from the slide, not its original heading.
     const next=sweep(road,p,car,angle,tx+nx*.001-p.x,tz+nz*.001-p.z);
     const pace=sign(tangent)*velocity;
     const impact=strike(next,p,car,angle,-nz*pace,nx*pace);
     if(!hit||impact.speed>hit.speed)hit=impact;
     state.corner=next;velocity=state.speed=0;break
   }
 }
 if(state)rubbing.set(road,state);else rubbing.delete(road);
 return {angle,velocity,wall,hit}
}

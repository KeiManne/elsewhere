// Local +X is the passenger side, -Z is forward. A car casts its full
// footprint on the road, including the rear bumper when it swings out.
const {cos,sin,PI,abs,hypot,max,min}=Math;
const edge=[];
for(const s of [-1,1]){
  for(let i=-7;i<=7;i++)edge.push([s,i/7]);
  for(let i=-3;i<=3;i++)edge.push([i/4,s])
}
const rim=Array.from({length:8},(_,i)=>[cos(i*PI/4),sin(i*PI/4)]);
export function overlap(x,z,a,w,l,b){
  const p=b.root?.position||b,dx=x-p.x,dz=z-p.z;
  if(abs(dx)>5.5||abs(dz)>5.5)return false;
  const yaw=b.root?.rotation.y??b.yaw,c=cos(yaw),s=sin(yaw);
  const u=abs(dx*c-dz*s),v=abs(dx*s+dz*c);
  if(!l)return max(0,u-b.width)**2+max(0,v-b.length)**2<w*w;
  const du=abs(cos(a-yaw)),dv=abs(sin(a-yaw));
  if(u>=b.width+w*du+l*dv||v>=b.length+l*du+w*dv)return false;
  return abs(dx*cos(a)-dz*sin(a))<w+b.width*du+b.length*dv&&
         abs(dx*sin(a)+dz*cos(a))<l+b.length*du+b.width*dv
}
export function lanes(blocked,cars=[],traffic=[]){
  const driving=(x,z)=>blocked(x,z,true);
  function obstruction(x,z,w,l,a,vehicle){
    for(const b of cars)if(b!==vehicle&&overlap(x,z,a,w,l,b))return b;
    for(const b of traffic)if(b!==vehicle&&overlap(x,z,a,w,l,b))return b;
    return null
  }
  function clear(x,z,w=.38,l=0,a=0,vehicle=null){
    return !obstruction(x,z,w,l,a,vehicle)
  }
  // Called only at the first unsafe pose. Average simultaneous samples so
  // that a square bumper hit has no preference for a left or right turn.
  function contact(x,z,vehicle,a){
    const {width:w,length:l}=vehicle,c=cos(a),s=sin(a);
    const other=obstruction(x,z,w,l,a,vehicle);
    if(other)return {other,material:cars.includes(other)?'car':'traffic'};
    let count=0,px=0,pz=0,probeX=x,probeZ=z;
    for(const [u,v] of edge){
      const q=x+c*u*w+s*v*l,r=z-s*u*w+c*v*l;
      if(!driving(q,r))continue;
      px+=q;pz+=r;count++;probeX=q;probeZ=r
    }
    return {other:null,material:'wall',x:count?px/count:x,z:count?pz/count:z,probeX,probeZ}
  }
  function safe(x,z,vehicle=null,a=0,staticOnly=false){
    if(blocked(x,z))return false;
    if(!vehicle){
      if(!clear(x,z,.32))return false;
      for(const [u,v] of rim)if(blocked(x+u*.27,z+v*.27))return false
    }else{
      const {width:w,length:l}=vehicle,c=cos(a),s=sin(a);
      if(!staticOnly&&!clear(x,z,w,l,a,vehicle))return false;
      for(const [u,v] of edge)if(driving(x+c*u*w+s*v*l,z-s*u*w+c*v*l))return false
    }
    return true
  }
  function roadside(p,vehicle,available){
    const x=min(65,max(-3,p.x)),z=min(64,max(-67,p.z));
    const candidates=[];
    for(let i=0;i<3;i++)for(const side of [-1,1]){
      candidates.push([30*i+side*1.85,z,z<0?PI:0]);
      candidates.push([side*2.15,z+(i+1)*(z<0?6:-6),z<0?PI:0])
    }
    for(let i=-60;i<=60;i+=40)for(const side of [-1,1]){
      candidates.push([x,i+side*1.85,x<30?-PI/2:PI/2]);
      candidates.push([x>45?50:x>30?40:22,i+side*2.23,-PI/2])
    }
    return candidates.filter(([u,v,a])=>safe(u,v,vehicle,a)&&available(u,v,a,vehicle)).sort(([a,b],[c,d])=>hypot(a-p.x,b-p.z)-hypot(c-p.x,d-p.z))
  }
  function move(p,x,z,vehicle,angle=0,yaw=0){
    const startX=p.x,startZ=p.z,length=hypot(x,z);
    // Limit both corner travel and translation, even at maximum boost.
    const steps=1+Math.floor((length+2.5*abs(yaw))/.135),dx=x/steps,dz=z/steps,da=yaw/steps;
    let wall=false;
    for(let i=0;i<steps;i++){
      if(safe(p.x+dx,p.z+dz,vehicle,angle+da)){
        angle+=da;p.x+=dx;p.z+=dz;continue
      }
      wall=true;
      // A foot skimming a parked car can still advance along its side.
      // Project the rejected step onto the same rounded outline as overlap.
      if(!vehicle&&length){
        const atX=p.x+dx,atZ=p.z+dz,b=obstruction(atX,atZ,.32,0,0,null);
        if(b){
          const centre=b.root?.position||b,yaw=b.root?.rotation.y??b.yaw,c=cos(yaw),s=sin(yaw);
          const u=(p.x-centre.x)*c-(p.z-centre.z)*s,v=(p.x-centre.x)*s+(p.z-centre.z)*c;
          const nx=u-min(b.width,max(-b.width,u)),nz=v-min(b.length,max(-b.length,v));
          const d=hypot(nx,nz);
          if(d>=.32){
            const normalX=(nx*c+nz*s)/d,normalZ=(nz*c-nx*s)/d;
            const push=.320001-d-(dx*normalX+dz*normalZ);
            const x=atX+normalX*push,z=atZ+normalZ*push;
            if(safe(x,z)){p.x=x;p.z=z;continue}
          }
        }
      }
      // A scrape can block the nose rotating without blocking forward motion.
      if(da&&safe(p.x+dx,p.z+dz,vehicle,angle)){p.x+=dx;p.z+=dz;continue}
      if(da&&safe(p.x,p.z,vehicle,angle+da))angle+=da;
      if(abs(dx)>1e-7&&safe(p.x+dx,p.z,vehicle,angle))p.x+=dx;
      else if(abs(dz)>1e-7&&safe(p.x,p.z+dz,vehicle,angle))p.z+=dz;
      else break
    }
    return {rate:length?min(1,hypot(p.x-startX,p.z-startZ)/length):1,wall,angle}
  }
  // Cars are low enough for the chase camera to see over. Only shorten
  // against buildings, gantries and kiosks, never against passing traffic.
  function distance(p,angle,range){
    const u=sin(angle),v=cos(angle);
    for(let i=.28;i<range;i+=.28){
      const x=p.x+u*i,z=p.z+v*i;
      if(x>=-6.4&&(blocked(x,z)||blocked(x-.26,z)||blocked(x+.26,z)||blocked(x,z-.26)||blocked(x,z+.26)))return max(.2,i-.31)
    }
    return range
  }
  // Keep the line to the jacket above any parked roof between us.
  // Fade the correction at the ends of each roof. Moving traffic is
  // handled by the lane height, so a passing taxi cannot bob the lens.
  function aboveCars(eye,p){
    const dx=eye.x-p.x,dz=eye.z-p.z,range=hypot(dx,dz);
    let height=eye.y;
    if(range<.6)return height;
    for(const b of cars){
      const centre=b.root.position,x=centre.x-p.x,z=centre.z-p.z;
      const along=(dx*x+dz*z)/range;
      if(along<0||along>range+1.5)continue;
      const side=abs(dx*z-dz*x)/range,off=max(0,along-range);
      const w=min(1,max(0,1.93-hypot(side,off)),along);
      if(!w)continue;
      const slope=(b.roof+.09-1.061)/max(.73,along-.79);
      const lift=min(1.68,1.061+slope*range-eye.y);
      height=max(height,eye.y+lift*w*w*(3-2*w))
    }
    return height
  }
  return {safe,clear,move,roadside,distance,aboveCars,blocked,driving,contact,door:(x,z,car)=>!blocked(x,z)&&clear(x,z,.089,0,0,car)}
}

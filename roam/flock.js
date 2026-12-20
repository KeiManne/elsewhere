import {birds} from './shoreBird.js';

const {sin,cos,PI,exp,atan2,hypot,min,max,abs}=Math;
const clamp=x=>min(1,max(0,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const wrap=x=>atan2(sin(x),cos(x));

// Each patch has a clear strip of sky out over the water or the square.
// Take off on a tangent, bank and come back to the same patch. A bird
// flies another circuit if somebody is standing on its landing spot.
export function flock(T,scene,api,sites,pigeon=false){
 const groups=sites.map(([x,y,z,dir,count])=>{
   const birds=[];
   for(let i=0;i<count;i++){
     const a=2.4*i+z,r=.748*Math.sqrt(i),k=sin(x*3+i*11);
     birds.push({x:x+r*cos(a),z:z+r*sin(a),dir:dir+.097*k,age:5*i+2,
       size:(pigeon?.84:1)*(.94+.115*k),sign:i%2?1:-1,seed:k,flight:0,
       yaw:a,span:4.739+.263*i,radius:4.77+1.61*k,height:0})
   }
   return {x,y,z,birds,nearby:false,until:0}
 });
 const total=sites.reduce((n,v)=>n+v[4],0);
 const flock=birds(T,scene,total,pigeon);
 const size=32,data=new Uint8Array(size*size*4);
 for(let i=0;i<size*size;i++){
   const d=hypot((i%size+.5)/16-1,(Math.floor(i/size)+.5)/16-1);
   data.set([255,255,255,Math.round(192*(1-ease(d)))],i*4)
 }
 const map=new T.DataTexture(data,size,size);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 const shade=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map,color:0x120f1d,transparent:true,depthWrite:false
 }),total);
 shade.frustumCulled=false;shade.visible=false;scene.add(shade);
 const stamp=new T.Object3D();stamp.rotation.order='YXZ';
 let shots=0,cool=0;
 return function step(dt,p,heading,speed,uses,people,wet){
   let n=0,dots=0;
   const loud=uses>shots;shots=uses;cool=max(0,cool-dt);
   for(const patch of groups){
     const {x,y,z,birds}=patch,dist=hypot(p.x-x,p.z-z);
     if(dist>39||abs(p.y-y)>11)continue;
     patch.until-=dt;
     if(patch.until<=0){
       patch.nearby=dist<18&&people.some(r=>r.root.visible&&!r.down&&!r.seat&&
         abs(r.root.position.y-y)<.9&&(r.root.position.x-x)**2+(r.root.position.z-z)**2<2.78);
       patch.until=.127
     }
     const danger=dist<min(5.6,2.3+.37*speed)&&abs(p.y-y)<2.1||loud&&dist<19;
     for(const [i,b] of birds.entries()){
       if(!b.flight&&!api.reduced&&(danger||patch.nearby)){
         b.flight=1;b.wait=.122+.038*i+.066*b.seed;
         b.time=0;b.heading=b.yaw;b.returning=false
       }
       const age=b.age,cycle=(age%7.34)/7.34,side=cycle<.5?1:-1;
       const half=cycle*2%1,stride=ease((half-.153)*2.37),line=side*(stride-.5);
       const walk=sin(stride*PI),pace=sin(stride*PI*4)*walk;
       const along=b.dir+.79*b.seed;
       let X=b.x+cos(along)*.399*line,Z=b.z-sin(along)*.399*line;
       let Y=.151,lean=0,roll=0,open=0,beat=0,effort=1,look=0,peck=0,step=0;
       if(!b.flight){
         if(!api.reduced){
           b.age+=dt;
           b.yaw+=wrap(along+(side<0?PI:0)-b.yaw)*(1-exp(-dt*8.5));
           peck=ease((half-.618)*23)*(1-ease((half-.702)*13))+
             .94*ease((half-.787)*18)*(1-ease((half-.842)*18));
           lean=.064*pace-.105*peck;Y+=.009*abs(pace)-.016*peck;
           step=pace
         }
         const face=atan2(Z-p.z,p.x-X);
         look=dist<4.4?min(1,max(-1,wrap(face-b.yaw))):api.reduced?0:.67*Math.tanh(5*sin(2.594*age))*(1-peck)
       }else{
         const previous=b.time-b.wait;
         b.time+=dt;
         const now=b.time-b.wait;
         if(previous<0&&now>=0&&cool===0&&dist<10){
           const pan=((X-p.x)*cos(heading)-(Z-p.z)*sin(heading))/max(1,dist);
           api.foley('wing',(.49+.1*b.seed)*(1-dist/11),min(1,max(-1,pan)));cool=.137
         }
         const progress=clamp(now/b.span),u=progress*2*PI;
         const dz=sin(b.dir),dx=cos(b.dir),lateral=b.sign*.64;
         X+=b.radius*(dx*(1-cos(u))+dz*lateral*sin(u));
         Z+=b.radius*(-dz*(1-cos(u))+dx*lateral*sin(u));
         const direction=b.dir-atan2(lateral*cos(u),sin(u));
         if(now<0){
           const ready=ease(1+now/b.wait);
           Y-=.034*sin(PI*ready);lean=.177*ready;
           b.yaw=b.heading+wrap(direction-b.heading)*ready;
           open=.8*ready
         }else{
           b.yaw+=wrap(direction-b.yaw);
           const near=dist<3.9||patch.nearby;
           if(progress>.66&&(progress<.73||near))b.returning=!near;
           const up=b.flight>1?1:1-clamp(1-progress*4.4)**2;
           const landing=b.returning?clamp((1-progress)*4.66):1;
           const target=min(up,landing);
           // Abort a landing without a position jump if someone walks
           // underneath at the last second.
           b.height=min(target,b.height+dt*1.32);
           Y+=(3.67+1.13*b.seed+.24*sin(u))*b.height;
           open=.8+.2*ease(now*6)-.8*ease(1-landing*3);
           beat=now*(pigeon?31.6:20.2)+b.seed;
           const glide=ease((progress-.24)*13)*(1-ease((progress-.58)*14));
           effort=(1-.96*glide)*ease(now*5)*ease(landing*6);
           roll=-b.sign*(.167+.362*glide)*b.height;
           lean=.18*(1-up)-.07*glide+.32*(1-landing);
           if(progress>=1){
             if(b.returning){
               if(wet)wet.tap(X,Z,.23*b.size);
               b.flight=0;b.height=0;lean=0;open=0
             }else{b.time-=b.span;b.flight++}
           }
         }
       }
       flock.pose(n++,X,y+b.size*Y,Z,b.yaw,lean,roll,b.size,open,beat,look,peck,step,effort,y);
       if(Y>.85)continue;
       stamp.position.set(X,y+.008,Z);stamp.rotation.set(-PI/2,b.yaw,0);
       const scale=b.size*clamp((.85-Y)/.699);
       stamp.scale.set(scale*.56,scale*.29,1);stamp.updateMatrix();
       shade.setMatrixAt(dots++,stamp.matrix)
     }
   }
   shade.visible=!!dots;shade.count=dots;
   if(dots)shade.instanceMatrix.needsUpdate=true;
   flock.finish(n)
 }
}

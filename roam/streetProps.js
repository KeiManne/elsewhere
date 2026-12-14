// Ocean Drive. The last two colliders belong to existing cable poles in coast.js.
// The kerb objects use a single draw per shape, including the reflective stripes.
const {sin,cos,abs,min,max,hypot,PI,exp}=Math;
const fixtures=[
 ['cone',-2.85,39.7],['cone',-2.68,38.2],['cone',-2.48,36.7],
 ['bin',-6.58,36.95],['bin',-6.55,36.02],
 ['post',-5.52,31.7],['post',-5.52,30.1],['post',-5.52,28.5],
 ['bin',4.14,40.11],['bin',4.14,39.23],
 ['cone',3.53,32.26],['cone',3.46,30.75],
 ['bin',-5.02,26.8],['bin',4.18,14.5],
 ['post',-3.82,14.88],['post',-3.82,13.16],
 ['pole',-5.31,34],['pole',-5.31,16],
 ['bin',-4.76,6.42],['cone',-4.14,4.97],['cone',-4.1,3.28]
];
const radii={cone:.24,bin:.35,post:.127,pole:.09};

function models(T,scene,items){
 const batches=new Map(),paint=new T.MeshStandardMaterial({roughness:.61});
 const dark=0x262935,white=0xf9ecc7,orange=0xef641d;
 const dummy=new T.Object3D(),colour=new T.Color(),body=new T.Object3D(),world=new T.Matrix4();
 for(const prop of items){
   prop.parts=[];
   function add(kind,tint,x,y,z,w,h,l){
     if(!batches.has(kind))batches.set(kind,[]);
     const list=batches.get(kind);
     dummy.position.set(x,y,z);dummy.scale.set(w,h,l);dummy.updateMatrix();
     const part={id:list.length,local:dummy.matrix.clone(),tint};
     list.push(part);prop.parts.push(part)
   }
   function round(y,r,h,tint){add('round',tint,0,y,0,r,h,r)}
   if(prop.kind==='cone'){
     add('box',dark,0,.036,0,.47,.072,.47);
     add('cone',orange,0,.388,0,.168,.65,.168);
     round(.388,.115,.106,white);round(.582,.078,.061,white);
     round(.712,.054,.018,dark)
   }else if(prop.kind==='bin'){
     const paint=prop.x<0?0x275259:0x3e635e;
     add('box',paint,0,.53,0,.555,.888,.496);
     add('box',dark,0,.976,0,.61,.05,.545);
     add('box',paint,0,1.01,0,.63,.046,.578);
     add('box',white,0,.77,.251,.293,.1,.009);
     add('box',dark,0,.77,.257,.215,.023,.006);
     for(const s of [-1,1]){
       add('box',dark,.26*s,.116,-.152,.066,.202,.165);
       add('box',paint,.213*s,.47,.248,.028,.543,.023);
       add('box',dark,.17*s,.934,.256,.152,.046,.051)
     }
   }else if(prop.kind==='post'){
     round(.049,.126,.098,dark);round(.438,.087,.825,0x274050);
     round(.654,.089,.06,white);round(.784,.09,.103,0xffb13b);
     round(.864,.099,.057,dark)
   }
 }
 for(const [kind,list] of batches){
   const geometry=kind==='box'?new T.BoxGeometry():new T.CylinderGeometry(kind==='cone'?.3:1,1,1,12);
   const mesh=new T.InstancedMesh(geometry,paint,list.length);
   mesh.castShadow=mesh.receiveShadow=true;
   // The original batch bounds don't cover props thrown towards the street.
   mesh.frustumCulled=false;
   for(const part of list){part.mesh=mesh;mesh.setColorAt(part.id,colour.set(part.tint))}
   scene.add(mesh)
 }
 return function pose(item){
   body.rotation.set(item.tilt,item.yaw,0,'YXZ');
   body.position.set(item.x,.014+item.height+sin(item.tilt)*item.r,item.z);
   body.updateMatrix();
   for(const {mesh,id,local} of item.parts){
     mesh.setMatrixAt(id,world.multiplyMatrices(body.matrix,local));mesh.instanceMatrix.needsUpdate=true
   }
 }
}

export function streetProps(T,scene,saved,road){
 const items=fixtures.map(([kind,x,z],i)=>({
   kind,x,z,r:radii[kind],yaw:x>0?-1.2:.32,tilt:0,height:0,vx:0,vz:0,vy:0,spin:0,
   fallen:false,...saved?.[i]
 }));
 const pose=models(T,scene,items);
 for(const item of items)pose(item);
 const footprint={width:.21,length:.21};
 function fly(o,dt){
   o.vy-=dt*9.81;o.height+=o.vy*dt;
   if(o.height<0){o.height=0;o.vy=o.vy<-.94?-.24*o.vy:0}
   const x=o.x+o.vx*dt,z=o.z+o.vz*dt;
   if(road&&!road.safe(x,z,footprint,0,true)){
     o.vx*=-.25;o.vz*=-.25
   }else{o.x=x;o.z=z}
   const drag=exp(-dt*(o.height>0?1.23:6.8));
   o.vx*=drag;o.vz*=drag;
   o.tilt=min(PI/2,o.tilt+o.spin*dt);
   if(!o.vy&&o.tilt===PI/2&&hypot(o.vx,o.vz)<.07)o.spin=0;
   pose(o)
 }
 function step(p,car,heading,velocity,dt,residents=[]){
   let hit=null;
   const c=cos(heading),s=sin(heading);
   function touch(x,z,r,item){
     const dx=x-p.x,dz=z-p.z;
     if(abs(dx)>3||abs(dz)>3)return;
     const side=dx*c-dz*s,ahead=-dx*s-dz*c;
     const lateral=max(0,abs(side)-car.width);
     if(lateral>=r)return;
     const depth=car.length+Math.sqrt(r*r-lateral*lateral)-abs(ahead);
     if(depth<=0||velocity*ahead<=0)return;
     const direction=Math.sign(velocity),speed=abs(velocity);
     const nx=direction*s,nz=direction*c;
     const flank=max(-1,min(1,side/car.width));
     const post=item?.kind==='post',rigid=!item||item.kind==='pole'||post&&speed<5;
     if(rigid){
       // Stop short of a pedestrian who couldn't find a safe escape route.
       const sideDepth=car.width+r-abs(side);
       const along=depth<=sideDepth;
       const push=along?depth+.002:(sideDepth+.002)*Math.sign(side);
       const u=p.x+push*(along?nx:-c),v=p.z+push*(along?nz:s);
       if(!road||road.safe(u,v,car,heading)){p.x=u;p.z=v}
       velocity=0
     }else{
       const force=min(1,speed/19);
       item.fallen=true;item.spin=4+force*7;item.vy=.78+force*3.23;
       const out=flank<0?-1:1;
       item.vx=-nx*(1+force*6)+c*out*(1.45+force*2.3);
       item.vz=-nz*(1+force*6)-s*out*(1.45+force*2.3);
       item.yaw=Math.atan2(item.vx,item.vz);
       velocity*=post?.54:item.kind==='bin'?.938:.978
     }
     if(!item||speed<.65)return;
     const impulse=speed*(rigid?1:post?.57:item.kind==='bin'?.29:.14);
     if(!hit||impulse>hit.speed)hit={x,z,nx,nz,speed:impulse,side:flank,material:post||rigid?'metal':'plastic'}
   }
   if(car&&velocity)for(const {root} of residents){
     if(root.visible&&!root.userData.seated)touch(root.position.x,root.position.z,.43)
   }
   for(const item of items){
     if(item.fallen){if(item.spin&&dt)fly(item,dt)}
     else if(car&&velocity)touch(item.x,item.z,item.r,item)
   }
   return {velocity,hit}
 }
 // All impacts share the same fall, bounce and saved resting position.
 function knock(x,y,z,dx,dz,radius){
   for(const o of items){
     if(o.kind==='pole'||o.fallen||Math.hypot(o.x-x,o.z-z)>radius+o.r)continue;
     if(y>(o.kind==='bin'?1.08:.88)+radius)continue;
     o.fallen=true;o.vx=dx*5;o.vz=dz*5;o.vy=2.16;o.spin=6.4;
     o.yaw=Math.atan2(dx,dz);
     return o.kind
   }
 }
 return {step,knock,snapshot:()=>items.map(({parts,...state})=>state)}
}

import {cabanas,canopy,beachCloth,towels} from './beachCanvas.js';
import {model,streetEnamel} from './streetMetal.js';
import {footpath} from './footpath.js';

// Preserve the order of existing snapshots. Cable poles are drawn by the coast.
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
 ['bin',-5.123,6.42],['cone',-4.14,4.97],['cone',-4.1,3.28],
 ...cabanas
];
const radii={cone:.24,bin:.35,post:.127,pole:.09,parasol:.059};

// Soft occlusion at the contact patch complements the hard sun shadow,
// including under awnings and on the far side of the shadow cascade.
function contacts(T,scene,count){
 const plane=new T.PlaneGeometry(2,2).rotateX(-PI/2);
 const strength=new T.InstancedBufferAttribute(new Float32Array(count),1);
 plane.setAttribute('weight',strength);
 const shade=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
   vertexShader:`
     attribute float weight;
     varying vec2 q;varying float press;
     void main(){
       q=position.xz;press=weight;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 q;varying float press;
     void main(){
       vec2 edge=max(abs(q)-.31,0.);
       float r=length(edge);
       float a=.41*(1.-smoothstep(.04,.32,r))+.32*(1.-smoothstep(.05,.69,r));
       gl_FragColor=vec4(.007,.004,.016,a*press);
     }`
 });
 const mesh=new T.InstancedMesh(plane,shade,count),m=new T.Object3D();
 mesh.frustumCulled=false;scene.add(mesh);
 return (slot,x,z,ground,yaw,half,depth,offset,h)=>{
   m.position.set(x+offset*sin(yaw),ground+.003,z+offset*cos(yaw));
   m.rotation.y=yaw;m.scale.set(half,1,depth);m.updateMatrix();
   mesh.setMatrixAt(slot,m.matrix);mesh.instanceMatrix.needsUpdate=true;
   strength.setX(slot,exp(-h*5.1));strength.needsUpdate=true
 }
}

function models(T,scene,items,lamps,cutaway){
 const batches=new Map(),paint=streetEnamel(T,lamps),body=new T.Object3D();
 for(const prop of items){
   if(prop.kind==='pole')continue;
   if(!batches.has(prop.kind))batches.set(prop.kind,[]);
   batches.get(prop.kind).push(prop)
 }
 const contact=contacts(T,scene,items.filter(o=>o.kind!=='pole').length);
 let slot=0;
 for(const [kind,list] of batches){
   const shade=kind==='parasol',geometry=shade?canopy(T):model(T,kind);
   const mesh=new T.InstancedMesh(geometry,shade?beachCloth(T,cutaway):paint,list.length);
   if(shade){
     list.forEach((p,id)=>mesh.setColorAt(id,new T.Color(cabanas[id][3])));
     towels(T,scene,mesh.material)
   }
   mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   list.forEach((prop,id)=>prop.parts={mesh,id,slot:slot++});
   scene.add(mesh)
 }
 return function pose(item){
   if(!item.parts)return;
   const {mesh,id,slot}=item.parts;
   const cone=item.kind==='cone',bin=item.kind==='bin';
   // Fallen cones rest on both the rubber base and the rim. The saved
   // angle still counts progress to a quarter turn for all props.
   const shade=item.kind==='parasol';
   const tilt=item.tilt*(shade?.664:cone?1.144:bin?.922:1.033),s=sin(tilt),c=cos(tilt);
   // Lowest point on the actual rim, handle or wheel as the model rotates.
   const pos=mesh.geometry.attributes.position.array;
   let lift=0;
   for(let j=1;j<pos.length;j+=3)lift=max(lift,pos[j+1]*s-pos[j]*c);
   const ground=footpath(item.x,item.z),stretch=shade?2.44:bin?1:cone?.74:.9;
   const wing=shade?.148+.678*s:bin?.497:cone?.402:.237;
   contact(slot,item.x,item.z,ground,item.yaw,wing,wing+stretch*s*.461,
     stretch*s*.4,item.height+.105*abs(s*c));
   body.rotation.set(tilt,item.yaw,0,'YXZ');
   body.position.set(item.x,ground+item.height+lift+.0006,item.z);
   body.updateMatrix();mesh.setMatrixAt(id,body.matrix);mesh.instanceMatrix.needsUpdate=true
 }
}

export function streetProps(T,scene,saved,road,lamps,cutaway){
 const items=fixtures.map(([kind,x,z],i)=>({
   kind,x,z,r:radii[kind],yaw:x>0?-1.2:.32,tilt:0,height:0,vx:0,vz:0,vy:0,spin:0,
   fallen:false,...saved?.[i]
 }));
 const pose=models(T,scene,items,lamps,cutaway);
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
     if(y>(o.kind==='parasol'?2.49:o.kind==='bin'?1.08:.88)+radius)continue;
     o.fallen=true;o.vx=dx*5;o.vz=dz*5;o.vy=2.16;o.spin=6.4;
     o.yaw=Math.atan2(dx,dz);
     return o.kind
   }
 }
 return {step,knock,snapshot:()=>items.map(({parts,...state})=>state)}
}

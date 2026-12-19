import {model,poleFinish} from './streetMetal.js';

// Each mast serves the two lanes travelling along its avenue.
export function avenueLight(junction,t){
 const step=(Math.floor(t*.66)+junction*3)%9;
 return step<4?2:step<5?1:0
}

// Small details at pavement height give the seafront a readable scale.
export function nightShift(T,scene,reduced,gloss,cutaway){
 const {sin,cos,abs,min,PI}=Math;
 const d=new T.Object3D(),c=new T.Color();
 let seed=27;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const colour=new T.MeshBasicMaterial({toneMapped:false});
 const posts=[];
 function pillar(x,y,z,w,h,l,ink,list=posts){
   d.position.set(x,y,z);d.scale.set(w,h,l);d.updateMatrix();list.push([d.matrix.clone(),ink])
 }
 function pack(list,geo,mat){
   const m=new T.InstancedMesh(geo,mat,list.length);
   list.forEach(([a,b],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c.set(b))});
   if(mat.isMeshStandardMaterial)m.castShadow=m.receiveShadow=true;
   scene.add(m);return m
 }
 const signals=[],masts=[];
 for(const x of [0,30,60])for(const z of [-60,-20,20,60]){
   for(const side of [-1,1]){
     const a=x+side*5.13,b=z-side*5.84;
     const steel=0x323a42,head=x+side*2.07;
     d.rotation.y=side>0?0:PI;pillar(a,0,b,1,1,1,0xffffff,masts);d.rotation.y=0;
     // The mast carries the lights over their lane and leaves the pavement clear.
     pillar(a-side*1.61,5.96,b,3.51,.109,.112,steel);
     d.rotation.z=-side*.54;
     pillar(a-side*.628,5.56,b,1.476,.072,.08,steel);
     d.rotation.z=0;
     pillar(head,5.81,b,.093,.39,.12,steel);
     pillar(head,5.23,b,.488,1.036,.29,0x1a2226);
     for(const edge of [-1,1])pillar(head+.223*edge,5.23,b+side*.15,.021,1.02,.035,0xe8af53);
     for(let i=0;i<3;i++){
       const y=5.546-i*.316;
       pillar(head,y+.136,b+side*.238,.28,.034,.247,0x24262b);
       pillar(head,y,b+side*.157,.207,.202,.041,0x271a28,signals)
     }
   }
 }
 const mast=pack(masts,model(T,'signal'),poleFinish(T,gloss,cutaway));
 mast.castShadow=mast.receiveShadow=true;
 pack(posts,new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.68}));
 const bulbs=pack(signals,new T.SphereGeometry(.5,12,8),colour);
 let phase=-1;
 const lamp=new T.PointLight(0xff6425,8,7,1.96),blue=new T.PointLight(0x38ceff,8,6,2);
 lamp.position.set(3.72,2.35,7.1);blue.position.set(32.8,2.6,-31);scene.add(lamp,blue);
 const count=165,motif=[];
 for(let i=0;i<count;i++)motif.push([rand()*44,rand()*17,rand()*44,.06+.26*rand()]);
 const motes=new T.BufferGeometry(),sparks=new Float32Array(3*165);
 const spray=new T.Points(motes,new T.PointsMaterial({color:0xffdca6,size:.036,blending:T.AdditiveBlending,transparent:true,opacity:.57,depthWrite:false}));
 motes.setAttribute('position',new T.BufferAttribute(sparks,3));spray.frustumCulled=false;scene.add(spray);
 // Soft contact under each shoe. All the pedestrians share a single draw.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#fff');fade.addColorStop(.48,'#ffffff88');fade.addColorStop(1,'#ffffff00');
 ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
 const foot=new T.Vector3();
 const shadow=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),color:0x150e23,depthWrite:false,transparent:true,opacity:.64}),48);
 shadow.frustumCulled=false;scene.add(shadow);
 // Pigment follows the grain of the wet road. Pool only after a fall has
 // settled, with the same depth and reflections as the contact shadows.
 const cloth=document.createElement('canvas');cloth.width=cloth.height=128;
 const ink=cloth.getContext('2d');
 ink.fillStyle='#741020';ink.beginPath();
 for(let j=0;j<=96;j++){
   const a=j*PI/48,r=44+3*sin(3*a)+3*cos(7*a)+4*sin(5*a)+rand()*3;
   ink.lineTo(64+cos(a)*r,64+sin(a)*r)
 }
 ink.fill();
 for(let j=0;j<45;j++){
   const a=j*2.4,r=39+rand()*19;
   ink.beginPath();ink.arc(64+cos(a)*r,64+sin(a)*r,.8+rand()**2*4,0,2*PI);ink.fill()
 }
 const stainMap=new T.CanvasTexture(cloth);stainMap.colorSpace=T.SRGBColorSpace;
 const stains=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:stainMap,
   depthWrite:false,transparent:true,opacity:.84}),16);
 stains.frustumCulled=false;stains.visible=false;scene.add(stains);
 function update(dt,t,p,car,velocity,turn,reduced,residents,hero){
   const clock=Math.floor(t*.66);
   if(clock!==phase){
     phase=clock;
     for(let i=0;i<signals.length;i++){
       const light=avenueLight(Math.floor(i/6),t);
       bulbs.setColorAt(i,c.set(i%3===light?[0xff4527,0xffb127,0x64ffc3][light]:0x38262b))
     }
     bulbs.instanceColor.needsUpdate=true
   }
   let k=0,marks=0;
   function shade(a,w,h,angle=0){
     d.rotation.set(-PI/2,angle,0,'YXZ');
     d.position.set(a.x,.041,a.z);d.scale.set(w,h,1);d.updateMatrix();shadow.setMatrixAt(k++,d.matrix)
   }
   function person({root,feet,down}){
     if(!root.visible||root.userData.seated)return;
     const a=root.position;
     const flat=down&&down.fall>.3&&down.fall<.82;
     const yaw=root.rotation.y;
     if(flat)shade(a,.94,2.4,yaw);else shade(a,1.32,.86);
     if(down?.fatal&&down.time>.56){
       const u=1-Math.exp(-.8*(down.time-.56)),s=down.side*.157,z=down.toward*.32;
       d.position.set(a.x+cos(yaw)*s+sin(yaw)*z,.037,a.z-sin(yaw)*s+cos(yaw)*z);
       d.rotation.set(-PI/2,yaw+down.spread,0,'YXZ');d.scale.set(1.016*u,(.74+down.spread*.24)*u,1);
       d.updateMatrix();stains.setMatrixAt(marks++,d.matrix)
     }
     if(!feet||a.distanceToSquared(p)>256)return;
     for(const shoe of feet){
       shoe.localToWorld(foot.set(0,-.07,-.064));
       const size=min(1,1.35-4*foot.y);
       if(size>0)shade(foot,.35*size,.53*size,root.rotation.y)
     }
   }
   for(const npc of residents)person(npc);
   if(hero)person(hero);else if(!car)shade(p,1.32,.86);
   shadow.count=k;shadow.instanceMatrix.needsUpdate=true;
   stains.visible=!!marks;stains.count=marks;
   if(marks)stains.instanceMatrix.needsUpdate=true;
   if(reduced){spray.visible=false;return}
   const speed=abs(velocity);
   spray.visible=!!car&&speed>5&&p.x< -8.5&&Math.abs(p.z)>24;
   if(spray.visible){
     spray.position.copy(p);spray.rotation.y=car.root.rotation.y;
     for(let i=0;i<165;i++){
       const u=(motif[i][1]+t*3.3)%1,spread=(motif[i][0]-22)/44;
       sparks.set([(i%2?-1:1)*(.87+u*spread*1.6)+turn*u*.86,.09+sin(u*PI)*motif[i][3]*min(2,speed*.085),1.38+u*velocity*.16],i*3)
     }
     motes.attributes.position.needsUpdate=true
   }
 }
 return {update}
}
